-- Clubes: página, votações, sessões, biblioteca e listas coletivas dentro dos grupos.
-- Os grupos, membros e conversas que já existem continuam iguais.
-- As pessoas apontam para auth.users de propósito, para a API não ver dois caminhos até profiles.

create table public.club_profiles (
  group_id uuid primary key references public.groups(id) on delete cascade,
  type text not null default 'amigos' check (type in ('amigos','cinema','series','jogos','fandom')),
  about text not null default '' check (char_length(about) <= 300),
  cover_url text,
  updated_at timestamptz not null default now()
);

-- Sessões marcadas: filme, série, jogo ou só um encontro
create table public.club_events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  title_id text references public.titles(id) on delete set null,
  name text not null default '' check (char_length(name) <= 80),
  place text not null default '' check (char_length(place) <= 120),
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index club_events_group_idx on public.club_events (group_id, starts_at);

create table public.club_event_people (
  event_id uuid not null references public.club_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  going boolean not null,
  primary key (event_id, user_id)
);

-- Votações: cada pessoa tem um voto e pode trocar enquanto estiver aberta
create table public.club_polls (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  question text not null check (char_length(question) between 1 and 120),
  closes_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index club_polls_group_idx on public.club_polls (group_id, created_at desc);

create table public.club_poll_options (
  poll_id uuid not null references public.club_polls(id) on delete cascade,
  title_id text not null references public.titles(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (poll_id, title_id)
);

create table public.club_votes (
  poll_id uuid not null references public.club_polls(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title_id text not null,
  primary key (poll_id, user_id),
  foreign key (poll_id, title_id)
    references public.club_poll_options(poll_id, title_id) on delete cascade
);

create table public.club_library (
  group_id uuid not null references public.groups(id) on delete cascade,
  title_id text not null references public.titles(id) on delete cascade,
  added_by uuid references auth.users(id) on delete set null,
  added_at timestamptz not null default now(),
  primary key (group_id, title_id)
);

-- Listas que todo o clube monta
create table public.club_lists (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create index club_lists_group_idx on public.club_lists (group_id, created_at desc);

create table public.club_list_items (
  list_id uuid not null references public.club_lists(id) on delete cascade,
  title_id text not null references public.titles(id) on delete cascade,
  added_by uuid references auth.users(id) on delete set null,
  added_at timestamptz not null default now(),
  primary key (list_id, title_id)
);

-- Tabelas fechadas: só o servidor acessa, depois de conferir quem é membro
do $$
declare t text;
begin
  foreach t in array array['club_profiles','club_events','club_event_people','club_polls',
    'club_poll_options','club_votes','club_library','club_lists','club_list_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar tabelas 9 e fechadas 9
select count(*) as tabelas, count(*) filter (where c.relrowsecurity) as fechadas
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'club\_%';
