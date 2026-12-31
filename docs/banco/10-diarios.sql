-- Diário de Gameplay: como foi viver um jogo, uma série ou um filme, em capítulos.
-- Rodar uma vez, depois da parte 6 (feed de atividades).
create table public.diaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title_id text not null references public.titles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  subtitle text not null default '' check (char_length(subtitle) <= 100),
  status text not null default 'andamento'
    check (status in ('andamento','concluido','pausado','abandonado')),
  is_public boolean not null default false,
  started_on date,
  finished_on date,
  hours numeric(6,1) check (hours between 0 and 99999),
  percent smallint check (percent between 0 and 100),
  runs smallint check (runs between 0 and 999),
  difficulty text not null default '' check (char_length(difficulty) <= 60),
  favorite_character text not null default '' check (char_length(favorite_character) <= 80),
  -- Anotações pessoais: o servidor só entrega para quem escreveu, mesmo em diário público
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (finished_on >= started_on)
);
create index diaries_user_idx on public.diaries (user_id, updated_at desc);
create index diaries_title_idx on public.diaries (title_id, updated_at desc);
create index diaries_public_idx on public.diaries (updated_at desc) where is_public;

create table public.diary_chapters (
  id uuid primary key default gen_random_uuid(),
  diary_id uuid not null references public.diaries(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  body text not null default '' check (char_length(body) <= 10000),
  happened_on date,
  -- Endereços das capturas no armazenamento fechado
  images text[] not null default '{}' check (cardinality(images) <= 6),
  created_at timestamptz not null default now()
);
create index diary_chapters_diary_idx on public.diary_chapters (diary_id, created_at);

-- Quem acompanha, e até quando já leu
create table public.diary_followers (
  diary_id uuid not null references public.diaries(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (diary_id, user_id)
);
create index diary_followers_user_idx on public.diary_followers (user_id);

-- Tabelas fechadas: só o servidor acessa
alter table public.diaries enable row level security;
alter table public.diary_chapters enable row level security;
alter table public.diary_followers enable row level security;
revoke all on public.diaries, public.diary_chapters, public.diary_followers
  from public, anon, authenticated;
grant all on public.diaries, public.diary_chapters, public.diary_followers to service_role;

-- Capítulos no feed. Só aparecem enquanto o diário é público (o servidor confere na hora).
alter table public.activities drop constraint if exists activities_kind_check;
alter table public.activities add constraint activities_kind_check
  check (kind in ('comecou','concluiu','episodio','tierlist','lista','medalha','comum','capitulo'));
alter table public.activity_settings drop constraint if exists activity_settings_hidden_check;
alter table public.activity_settings add constraint activity_settings_hidden_check
  check (hidden <@ array['biblioteca','episodios','listas','medalhas','comum','diarios']);

create or replace function private.activity_chapter() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    delete from public.activities where kind = 'capitulo' and ref = old.id::text;
    return null;
  end if;
  insert into public.activities (user_id, kind, ref, title_id)
    select d.user_id, 'capitulo', new.id::text, d.title_id
    from public.diaries d where d.id = new.diary_id and d.is_public
    on conflict do nothing;
  return null;
exception when others then
  -- O feed nunca pode impedir alguém de salvar o diário.
  raise warning 'activities: %', sqlerrm;
  return null;
end $$;

-- Diário que vira público leva os capítulos já escritos, com a data de cada um
create or replace function private.activity_diary() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_public and not old.is_public then
    insert into public.activities (user_id, kind, ref, title_id, created_at)
      select new.user_id, 'capitulo', c.id::text, new.title_id, c.created_at
      from public.diary_chapters c where c.diary_id = new.id
      on conflict do nothing;
  end if;
  return null;
exception when others then
  raise warning 'activities: %', sqlerrm;
  return null;
end $$;

revoke all on function private.activity_chapter(), private.activity_diary()
  from public, anon, authenticated;
create trigger chapter_activity after insert or delete on public.diary_chapters
  for each row execute function private.activity_chapter();
create trigger diary_activity after update of is_public on public.diaries
  for each row execute function private.activity_diary();

-- Denúncia de diário e de capítulo
alter table public.content_reports drop constraint if exists content_reports_kind_check;
alter table public.content_reports add constraint content_reports_kind_check
  check (kind in ('perfil','post','comentario','episodio','mensagem','grupo','lista','tierlist',
    'tiercoment','ativcoment','diario','capitulo'));

notify pgrst, 'reload schema';

-- Conferência: deve mostrar tabelas 3, fechadas 3 e gatilhos 2
select count(*) as tabelas, count(*) filter (where c.relrowsecurity) as fechadas,
  (select count(*) from pg_trigger where tgname in ('chapter_activity','diary_activity')) as gatilhos
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('diaries','diary_chapters','diary_followers');
