-- Livros: a obra continua em "titles"; aqui ficam os dados literários, as edições e a leitura.
-- Rodar uma vez, depois das partes 1 a 11 (a 2 é opcional). Ou roda tudo, ou não muda nada.
begin;

-- 1) O TIPO "livro" --------------------------------------------------------------------------
alter table public.titles drop constraint if exists titles_kind_check;
alter table public.titles add constraint titles_kind_check
  check (kind in ('jogo','serie','filme','livro'));
alter table public.tier_lists drop constraint if exists tier_lists_kind_check;
alter table public.tier_lists add constraint tier_lists_kind_check
  check (kind in ('serie','filme','jogo','livro','personagem'));

-- 2) CATÁLOGO LITERÁRIO ----------------------------------------------------------------------
-- A obra. work_key é a obra na Open Library: uma obra, um título só.
create table public.books (
  title_id text primary key references public.titles(id) on delete cascade,
  work_key text unique check (work_key ~ '^OL[0-9]+W$'),
  original_title text,
  authors text[] not null default '{}',
  saga text,
  saga_order numeric(6,1) check (saga_order >= 0),
  characters text[] not null default '{}',
  cover_url text check (cover_url ~ '^https://'),
  source text not null default 'openlibrary'
);
create index books_saga_idx on public.books (saga) where saga is not null;

-- As edições de cada obra. "published" é o que a fonte informa: só o ano, ou o dia.
create table public.book_editions (
  id uuid primary key default gen_random_uuid(),
  title_id text not null references public.titles(id) on delete cascade,
  source_key text not null unique,
  name text,
  isbn10 text check (isbn10 ~ '^[0-9]{9}[0-9X]$'),
  isbn13 text unique check (isbn13 ~ '^97[89][0-9]{10}$'),
  publisher text,
  published text check (published ~ '^[0-9]{4}(-[0-9]{2}-[0-9]{2})?$'),
  language text,
  pages int check (pages between 1 and 20000),
  format text check (format in ('fisico','digital','audio')),
  cover_url text check (cover_url ~ '^https://')
);
create index book_editions_title_idx on public.book_editions (title_id);

alter table public.books enable row level security;
alter table public.book_editions enable row level security;
revoke all on public.books, public.book_editions from public, anon, authenticated;
grant select on public.books, public.book_editions to authenticated;
grant all on public.books, public.book_editions to service_role;
create policy "catalogo de livros" on public.books for select to authenticated using (true);
create policy "catalogo de edicoes" on public.book_editions for select to authenticated using (true);

-- 3) LEITURA DE CADA PESSOA ------------------------------------------------------------------
-- Só o servidor acessa, e cada pessoa recebe apenas a própria.
create table public.book_reading (
  user_id uuid not null references auth.users(id) on delete cascade,
  title_id text not null references public.titles(id) on delete cascade,
  edition_id uuid references public.book_editions(id) on delete set null,
  format text check (format in ('fisico','digital','audio')),
  page int check (page between 0 and 20000),
  pages int check (pages between 1 and 20000),
  minutes int check (minutes between 0 and 60000),
  minutes_total int check (minutes_total between 1 and 60000),
  percent int check (percent between 0 and 100),
  started_on date,
  finished_on date,
  rereads int not null default 0 check (rereads between 0 and 99),
  updated_at timestamptz not null default now(),
  primary key (user_id, title_id),
  check (page is null or pages is null or page <= pages),
  check (minutes is null or minutes_total is null or minutes <= minutes_total),
  check (started_on is null or finished_on is null or started_on <= finished_on)
);
-- Cada vez que o livro foi terminado: 1 é a primeira leitura, 2 a primeira releitura…
create table public.book_finishes (
  user_id uuid not null references auth.users(id) on delete cascade,
  title_id text not null references public.titles(id) on delete cascade,
  number int not null check (number >= 1),
  started_on date,
  finished_on date not null,
  pages int,
  primary key (user_id, title_id, number)
);
create index book_finishes_day_idx on public.book_finishes (user_id, finished_on desc);

alter table public.book_reading enable row level security;
alter table public.book_finishes enable row level security;
revoke all on public.book_reading, public.book_finishes from public, anon, authenticated;
grant all on public.book_reading, public.book_finishes to service_role;

-- As datas acompanham o status da biblioteca
create or replace function private.book_status() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if tg_op = 'DELETE' then
    delete from public.book_reading where user_id = old.user_id and title_id = old.title_id;
    delete from public.book_finishes where user_id = old.user_id and title_id = old.title_id;
    return null;
  end if;
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then return null; end if;
  if not exists (select 1 from public.titles where id = new.title_id and kind = 'livro') then
    return null;
  end if;

  insert into public.book_reading (user_id, title_id) values (new.user_id, new.title_id)
    on conflict do nothing;
  if new.status = 'Lido' then
    update public.book_reading set
        finished_on = coalesce(finished_on, greatest(today, started_on)),
        percent = 100, page = coalesce(pages, page), minutes = coalesce(minutes_total, minutes),
        updated_at = now()
      where user_id = new.user_id and title_id = new.title_id;
  elsif new.status = 'Relendo' then
    -- Terminou antes: começa outra leitura. Sem registro anterior: já é uma releitura.
    update public.book_reading set
        rereads = case when finished_on is not null then least(rereads + 1, 99)
          else greatest(rereads, 1) end,
        started_on = case when finished_on is not null then today
          else coalesce(started_on, today) end,
        page = case when finished_on is not null then null else page end,
        minutes = case when finished_on is not null then null else minutes end,
        percent = case when finished_on is not null then null else percent end,
        finished_on = null, updated_at = now()
      where user_id = new.user_id and title_id = new.title_id;
  else
    -- Deixou de estar lido: a leitura volta a ficar aberta
    update public.book_reading set
        started_on = case when new.status = 'Lendo' then coalesce(started_on, today)
          else started_on end,
        page = case when finished_on is not null then null else page end,
        minutes = case when finished_on is not null then null else minutes end,
        percent = case when finished_on is not null then null else percent end,
        finished_on = null, updated_at = now()
      where user_id = new.user_id and title_id = new.title_id;
  end if;
  return null;
exception when others then
  -- O registro da leitura nunca pode impedir alguém de salvar a biblioteca.
  raise warning 'book_status: %', sqlerrm;
  return null;
end $$;

-- As conclusões acompanham a leitura
create or replace function private.book_finish() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.book_finishes where user_id = new.user_id and title_id = new.title_id
    and (number > new.rereads + 1 or (number = new.rereads + 1 and new.finished_on is null));
  if new.finished_on is not null then
    insert into public.book_finishes (user_id, title_id, number, started_on, finished_on, pages)
      values (new.user_id, new.title_id, new.rereads + 1, new.started_on, new.finished_on, new.pages)
      on conflict (user_id, title_id, number) do update
        set started_on = excluded.started_on, finished_on = excluded.finished_on, pages = excluded.pages;
  end if;
  return null;
exception when others then
  raise warning 'book_finish: %', sqlerrm;
  return null;
end $$;

-- 4) FEED: começar e terminar um livro -------------------------------------------------------
create or replace function private.activity_library() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  buddy uuid;
begin
  if tg_op = 'DELETE' then
    delete from public.activities
      where title_id = old.title_id
        and ((user_id = old.user_id and kind in ('comecou', 'concluiu', 'comum'))
          or (friend_id = old.user_id and kind = 'comum'));
    return null;
  end if;

  if tg_op = 'INSERT' or new.status is distinct from old.status then
    if new.status in ('Jogando', 'Assistindo', 'Lendo', 'Relendo') then
      insert into public.activities (user_id, kind, ref, title_id)
        values (new.user_id, 'comecou', new.title_id, new.title_id) on conflict do nothing;
    elsif new.status is null or new.status in ('Quero jogar', 'Quero assistir', 'Quero ler') then
      delete from public.activities
        where user_id = new.user_id and kind = 'comecou' and title_id = new.title_id;
    end if;
    if new.status in ('Concluído', 'Assistido', 'Lido') then
      insert into public.activities (user_id, kind, ref, title_id)
        values (new.user_id, 'concluiu', new.title_id, new.title_id) on conflict do nothing;
    elsif new.status is distinct from 'Relendo' then
      delete from public.activities
        where user_id = new.user_id and kind = 'concluiu' and title_id = new.title_id;
    end if;
  end if;

  if tg_op = 'INSERT' then
    select l.user_id into buddy
      from public.library_entries l
      join public.follows a on a.follower_id = new.user_id and a.following_id = l.user_id
      join public.follows b on b.follower_id = l.user_id and b.following_id = new.user_id
      where l.title_id = new.title_id and l.user_id <> new.user_id
      order by l.updated_at desc limit 1;
    if buddy is not null then
      insert into public.activities (user_id, kind, ref, title_id, friend_id)
        values (new.user_id, 'comum', new.title_id, new.title_id, buddy) on conflict do nothing;
    end if;
  end if;
  return null;
exception when others then
  -- O feed nunca pode impedir alguém de salvar a biblioteca.
  raise warning 'activities: %', sqlerrm;
  return null;
end $$;

revoke all on function private.book_status(), private.book_finish(), private.activity_library()
  from public, anon, authenticated;
create trigger library_books after insert or update or delete on public.library_entries
  for each row execute function private.book_status();
create trigger reading_finish after insert or update on public.book_reading
  for each row execute function private.book_finish();

commit;
notify pgrst, 'reload schema';

-- Conferência: deve mostrar tabelas 4, gatilhos 2 e tipos 2
select
  (select count(*) from information_schema.tables where table_schema = 'public'
    and table_name in ('books','book_editions','book_reading','book_finishes')) as tabelas,
  (select count(*) from pg_trigger where tgname in ('library_books','reading_finish')) as gatilhos,
  (select count(*) from pg_constraint where conname in ('titles_kind_check','tier_lists_kind_check')
    and pg_get_constraintdef(oid) like '%livro%') as tipos;
