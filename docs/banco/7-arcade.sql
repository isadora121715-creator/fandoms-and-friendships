-- Lorebox Arcade. Rodar depois da parte 1.
-- Cada rodada guarda as perguntas e as respostas certas; só o servidor lê.
create table public.arcade_rounds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game text not null check (game in ('poster','quiz','duelo','personagem','tempo','sinopse')),
  theme text not null check (char_length(theme) between 1 and 40),
  questions jsonb not null check (jsonb_typeof(questions) = 'array' and octet_length(questions::text) <= 40000),
  results jsonb not null default '[]' check (jsonb_typeof(results) = 'array' and octet_length(results::text) <= 5000),
  step smallint not null default 0 check (step between 0 and 20),
  hints smallint not null default 0 check (hints between 0 and 10),
  score integer not null default 0 check (score between 0 and 1000),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index arcade_rounds_user_idx on public.arcade_rounds (user_id, created_at desc);
create index arcade_rounds_finished_idx on public.arcade_rounds (finished_at) where finished_at is not null;

-- Desafio entre amigos: as duas pessoas respondem às mesmas perguntas.
create table public.arcade_duels (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.arcade_rounds(id) on delete cascade,
  challenger_id uuid not null references public.profiles(id) on delete cascade,
  opponent_id uuid not null references public.profiles(id) on delete cascade,
  opponent_round_id uuid unique references public.arcade_rounds(id) on delete set null,
  declined boolean not null default false,
  created_at timestamptz not null default now(),
  unique (round_id, opponent_id),
  check (challenger_id <> opponent_id)
);
create index arcade_duels_challenger_idx on public.arcade_duels (challenger_id, created_at desc);
create index arcade_duels_opponent_idx on public.arcade_duels (opponent_id, created_at desc);

-- Tabelas fechadas: só o servidor acessa
alter table public.arcade_rounds enable row level security;
alter table public.arcade_duels enable row level security;
revoke all on public.arcade_rounds, public.arcade_duels from public, anon, authenticated;
grant all on public.arcade_rounds, public.arcade_duels to service_role;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar tabelas 2 e fechadas 2
select
  (select count(*) from information_schema.tables where table_schema = 'public'
    and table_name in ('arcade_rounds','arcade_duels')) as tabelas,
  (select count(*) from pg_class where oid in
    ('public.arcade_rounds'::regclass, 'public.arcade_duels'::regclass) and relrowsecurity) as fechadas;
