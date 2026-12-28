-- Feed de atividades. Rodar depois das partes 1, 3 e 4.
-- Uma linha por acontecimento. "ref" evita repetir: o mesmo título só é "concluído" uma vez.
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('comecou','concluiu','episodio','tierlist','lista','medalha','comum')),
  ref text not null,
  title_id text references public.titles(id) on delete cascade,
  list_id uuid references public.lists(id) on delete cascade,
  tier_list_id uuid references public.tier_lists(id) on delete cascade,
  friend_id uuid references public.profiles(id) on delete cascade,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
create index activities_recent_idx on public.activities (created_at desc);
create index activities_user_idx on public.activities (user_id, created_at desc);

create table public.activity_likes (
  activity_id uuid not null references public.activities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (activity_id, user_id)
);
create table public.activity_saves (
  activity_id uuid not null references public.activities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (activity_id, user_id)
);
create table public.activity_comments (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index activity_comments_activity_idx on public.activity_comments (activity_id, created_at);

-- O que cada pessoa não quer mostrar, e se a nota dos episódios pode aparecer (de início, não).
create table public.activity_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  hidden text[] not null default '{}'
    check (hidden <@ array['biblioteca','episodios','listas','medalhas','comum']),
  episode_rating boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Tabelas fechadas: só o servidor acessa
alter table public.activities enable row level security;
alter table public.activity_likes enable row level security;
alter table public.activity_saves enable row level security;
alter table public.activity_comments enable row level security;
alter table public.activity_settings enable row level security;
revoke all on public.activities, public.activity_likes, public.activity_saves,
  public.activity_comments, public.activity_settings from public, anon, authenticated;
grant all on public.activities, public.activity_likes, public.activity_saves,
  public.activity_comments, public.activity_settings to service_role;

create schema if not exists private;

-- Biblioteca: começou, concluiu, e novo título em comum com quem segue de volta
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
    if new.status in ('Jogando', 'Assistindo') then
      insert into public.activities (user_id, kind, ref, title_id)
        values (new.user_id, 'comecou', new.title_id, new.title_id) on conflict do nothing;
    elsif new.status is null or new.status in ('Quero jogar', 'Quero assistir') then
      delete from public.activities
        where user_id = new.user_id and kind = 'comecou' and title_id = new.title_id;
    end if;
    if new.status in ('Concluído', 'Assistido') then
      insert into public.activities (user_id, kind, ref, title_id)
        values (new.user_id, 'concluiu', new.title_id, new.title_id) on conflict do nothing;
    else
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

-- Episódio avaliado (a nota fica aqui, mas só aparece se a pessoa permitir)
create or replace function private.activity_episode() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  what text;
  r record;
  key text;
begin
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  key := r.title_id || ':' || r.season || ':' || r.episode;
  if tg_op = 'DELETE' or r.rating is null then
    delete from public.activities where user_id = r.user_id and kind = 'episodio' and ref = key;
    return null;
  end if;
  if tg_op = 'UPDATE' and new.rating is not distinct from old.rating then return null; end if;
  select t.kind into what from public.titles t where t.id = r.title_id;
  if what = 'serie' then
    insert into public.activities as a (user_id, kind, ref, title_id, data)
      values (r.user_id, 'episodio', key, r.title_id,
        jsonb_build_object('season', r.season, 'episode', r.episode, 'rating', r.rating))
      on conflict (user_id, kind, ref) do update set data = excluded.data;
  end if;
  return null;
exception when others then
  raise warning 'activities: %', sqlerrm;
  return null;
end $$;

-- Listas públicas (se virar particular, sai do feed)
create or replace function private.activity_list() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_public then
    insert into public.activities (user_id, kind, ref, list_id)
      values (new.user_id, 'lista', new.id::text, new.id) on conflict do nothing;
  else
    delete from public.activities where kind = 'lista' and list_id = new.id;
  end if;
  return null;
exception when others then
  raise warning 'activities: %', sqlerrm;
  return null;
end $$;

create or replace function private.activity_tier_list() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.activities (user_id, kind, ref, tier_list_id, title_id)
    values (new.user_id, 'tierlist', new.id::text, new.id, new.title_id) on conflict do nothing;
  return null;
exception when others then
  raise warning 'activities: %', sqlerrm;
  return null;
end $$;

-- Medalhas de um mês encerrado
create or replace function private.activity_medal() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_array_length(new.medals) > 0 then
    insert into public.activities (user_id, kind, ref, data)
      values (new.user_id, 'medalha', new.month::text,
        jsonb_build_object('month', new.month, 'medals', new.medals))
      on conflict do nothing;
  end if;
  return null;
exception when others then
  raise warning 'activities: %', sqlerrm;
  return null;
end $$;

revoke all on function private.activity_library(), private.activity_episode(),
  private.activity_list(), private.activity_tier_list(), private.activity_medal()
  from public, anon, authenticated;

create trigger library_activity after insert or update or delete on public.library_entries
  for each row execute function private.activity_library();
create trigger episode_activity after insert or update or delete on public.episode_ratings
  for each row execute function private.activity_episode();
create trigger list_activity after insert or update of is_public on public.lists
  for each row execute function private.activity_list();
create trigger tier_list_activity after insert on public.tier_lists
  for each row execute function private.activity_tier_list();
create trigger medal_activity after insert on public.competition_results
  for each row execute function private.activity_medal();

-- Denúncia de comentário feito em uma atividade
alter table public.content_reports drop constraint if exists content_reports_kind_check;
alter table public.content_reports add constraint content_reports_kind_check
  check (kind in ('perfil','post','comentario','episodio','mensagem','grupo','lista','tierlist','tiercoment','ativcoment'));

-- Para o feed não começar vazio: o que já aparecia nos perfis (episódios ficam de fora)
insert into public.activities (user_id, kind, ref, title_id, created_at)
  select user_id, case when status in ('Concluído','Assistido') then 'concluiu' else 'comecou' end,
    title_id, title_id, updated_at
  from public.library_entries where status in ('Concluído','Assistido','Jogando','Assistindo')
  on conflict do nothing;
insert into public.activities (user_id, kind, ref, list_id, created_at)
  select user_id, 'lista', id::text, id, created_at from public.lists where is_public
  on conflict do nothing;
insert into public.activities (user_id, kind, ref, tier_list_id, title_id, created_at)
  select user_id, 'tierlist', id::text, id, title_id, created_at from public.tier_lists
  on conflict do nothing;
insert into public.activities (user_id, kind, ref, data, created_at)
  select user_id, 'medalha', month::text, jsonb_build_object('month', month, 'medals', medals), created_at
  from public.competition_results where jsonb_array_length(medals) > 0
  on conflict do nothing;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar tabelas 5 e gatilhos 5
select
  (select count(*) from information_schema.tables where table_schema = 'public'
    and table_name in ('activities','activity_likes','activity_saves','activity_comments','activity_settings')) as tabelas,
  (select count(*) from pg_trigger where tgname in
    ('library_activity','episode_activity','list_activity','tier_list_activity','medal_activity')) as gatilhos,
  (select count(*) from public.activities) as atividades;
