-- Competição do mês e medalhas. Funciona antes ou depois das outras partes.
-- O que cada pessoa viu ou jogou em cada mês. Preenchido pelos gatilhos abaixo.
create table public.watch_log (
  user_id uuid not null references public.profiles(id) on delete cascade,
  month date not null,
  title_id text not null references public.titles(id) on delete cascade,
  season int not null default 0,  -- 0 para filmes e jogos
  episode int not null default 0,
  day date not null,
  times int not null default 1,
  primary key (user_id, month, title_id, season, episode)
);
create index watch_log_title_idx on public.watch_log (title_id);
create index watch_log_month_idx on public.watch_log (month);

-- Resultado de um mês encerrado: com quem a pessoa competiu e as medalhas que ganhou.
create table public.competition_results (
  user_id uuid not null references public.profiles(id) on delete cascade,
  month date not null,
  circle uuid[] not null,
  medals jsonb not null check (jsonb_typeof(medals) = 'array'),
  created_at timestamptz not null default now(),
  primary key (user_id, month)
);

-- Tabelas fechadas: só o servidor acessa
alter table public.watch_log enable row level security;
alter table public.competition_results enable row level security;
revoke all on public.watch_log, public.competition_results from public, anon, authenticated;
grant all on public.watch_log, public.competition_results to service_role;

create schema if not exists private;

-- Biblioteca: filme assistido, jogo jogado, episódios até onde a pessoa chegou
create or replace function private.log_library() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Sao_Paulo')::date;
  this_month date := date_trunc('month', today)::date;
  what text;
  s0 int := 0; e0 int := 0; s1 int; e1 int;
begin
  if tg_op = 'DELETE' then
    delete from public.watch_log
      where user_id = old.user_id and month = this_month and title_id = old.title_id;
    return null;
  end if;

  select kind into what from public.titles where id = new.title_id;

  if what in ('filme', 'jogo') then
    if tg_op = 'UPDATE' and new.status is not distinct from old.status then return null; end if;
    if (what = 'filme' and new.status = 'Assistido')
       or (what = 'jogo' and new.status in ('Jogando', 'Concluído')) then
      insert into public.watch_log (user_id, month, title_id, day)
        values (new.user_id, this_month, new.title_id, today)
        on conflict do nothing;
    elsif what = 'filme' or new.status is distinct from 'Abandonado' then
      delete from public.watch_log
        where user_id = new.user_id and month = this_month and title_id = new.title_id;
    end if;
    return null;
  end if;

  if what = 'serie' then
    if tg_op = 'UPDATE' then
      s0 := coalesce(old.season, 0); e0 := coalesce(old.episode, 0);
    end if;
    s1 := coalesce(new.season, 0); e1 := coalesce(new.episode, 0);
    if (s1, e1) > (s0, e0) then
      -- No máximo 100 por vez; de outra temporada, só conta a que foi marcada.
      insert into public.watch_log (user_id, month, title_id, season, episode, day)
        select new.user_id, this_month, new.title_id, s1, n, today
        from generate_series(greatest(case when s1 = s0 then e0 + 1 else 1 end, e1 - 99), e1) n
        on conflict do nothing;
    elsif (s1, e1) < (s0, e0) then
      delete from public.watch_log
        where user_id = new.user_id and month = this_month and title_id = new.title_id
          and (season, episode) > (s1, e1);
    end if;
  end if;
  return null;
exception when others then
  -- A competição nunca pode impedir alguém de salvar a biblioteca.
  raise warning 'watch_log: %', sqlerrm;
  return null;
end $$;

-- "Assisti de novo" (2x, 3x…): conta no mês em que foi revisto
create or replace function private.log_rewatch() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Sao_Paulo')::date;
  this_month date := date_trunc('month', today)::date;
  what text;
  diff int := greatest(coalesce(new.watch_count, 0), 1);
  s int := new.season; e int := new.episode;
begin
  diff := diff - case when tg_op = 'UPDATE' then greatest(coalesce(old.watch_count, 0), 1) else 1 end;
  if diff = 0 then return null; end if;
  select kind into what from public.titles where id = new.title_id;
  if what = 'filme' then s := 0; e := 0; end if;
  if diff > 0 then
    insert into public.watch_log as w (user_id, month, title_id, season, episode, day, times)
      values (new.user_id, this_month, new.title_id, s, e, today, diff)
      on conflict (user_id, month, title_id, season, episode)
      do update set times = w.times + excluded.times;
  else
    delete from public.watch_log
      where user_id = new.user_id and month = this_month and title_id = new.title_id
        and season = s and episode = e and times + diff <= 0;
    update public.watch_log set times = times + diff
      where user_id = new.user_id and month = this_month and title_id = new.title_id
        and season = s and episode = e;
  end if;
  return null;
exception when others then
  raise warning 'watch_log: %', sqlerrm;
  return null;
end $$;

revoke all on function private.log_library(), private.log_rewatch() from public, anon, authenticated;

create trigger library_watch_log after insert or update or delete on public.library_entries
  for each row execute function private.log_library();
create trigger ratings_watch_log after insert or update on public.episode_ratings
  for each row execute function private.log_rewatch();

notify pgrst, 'reload schema';

-- Conferência: deve mostrar tabelas 2 e gatilhos 2
select
  (select count(*) from information_schema.tables
    where table_schema = 'public' and table_name in ('watch_log', 'competition_results')) as tabelas,
  (select count(*) from pg_trigger
    where tgname in ('library_watch_log', 'ratings_watch_log')) as gatilhos;
