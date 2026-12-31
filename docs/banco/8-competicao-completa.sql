-- Competição completa: ranking geral, temporadas, votos em listas, eventos e metas.
-- Rodar depois das partes 3, 4 e 7.

-- Voto em lista pública de outra pessoa. A pessoa aponta para auth.users de propósito: apontando
-- para profiles, a API veria dois caminhos entre listas e perfis e a página de listas pararia.
create table public.list_votes (
  list_id uuid not null references public.lists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (list_id, user_id)
);
create index list_votes_created_idx on public.list_votes (created_at);

-- Quem não quer aparecer no ranking geral
create table public.competition_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  public_ranking boolean not null default true
);

-- Meses ("2026-12-01") e temporadas ("2026-T4") já encerrados, com o fandom vencedor
create table public.competition_periods (
  period text primary key check (period ~ '^\d{4}-((0[1-9]|1[0-2])-01|T[1-4])$'),
  fandom_id text references public.titles(id) on delete set null,
  fandom_points int not null default 0,
  closed_at timestamptz not null default now()
);

-- Pódio de cada período encerrado e quem ajudou nos desafios coletivos cumpridos
create table public.competition_champions (
  period text not null,
  category text not null check (char_length(category) between 1 and 40),
  user_id uuid not null references public.profiles(id) on delete cascade,
  place smallint not null check (place between 1 and 3),
  n int not null,
  what text not null default '',
  created_at timestamptz not null default now(),
  primary key (period, category, user_id)
);
create index competition_champions_user_idx on public.competition_champions (user_id);

-- Medalhas exclusivas de eventos
create table public.event_medals (
  user_id uuid not null references public.profiles(id) on delete cascade,
  event text not null check (char_length(event) between 1 and 40),
  year int not null,
  created_at timestamptz not null default now(),
  primary key (user_id, event, year)
);

-- Metas pessoais: só a própria pessoa vê
create table public.personal_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  metric text not null check (char_length(metric) between 1 and 20),
  target int not null check (target between 1 and 1000),
  period text not null check (period ~ '^\d{4}-((0[1-9]|1[0-2])-01|T[1-4])$'),
  created_at timestamptz not null default now()
);
create index personal_goals_user_idx on public.personal_goals (user_id, created_at desc);

-- Tabelas fechadas: só o servidor acessa
alter table public.list_votes enable row level security;
alter table public.competition_settings enable row level security;
alter table public.competition_periods enable row level security;
alter table public.competition_champions enable row level security;
alter table public.event_medals enable row level security;
alter table public.personal_goals enable row level security;
revoke all on public.list_votes, public.competition_settings, public.competition_periods,
  public.competition_champions, public.event_medals, public.personal_goals
  from public, anon, authenticated;
grant all on public.list_votes, public.competition_settings, public.competition_periods,
  public.competition_champions, public.event_medals, public.personal_goals to service_role;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar tabelas 6 e fechadas 6
select count(*) as tabelas, count(*) filter (where c.relrowsecurity) as fechadas
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and c.relname in
  ('list_votes','competition_settings','competition_periods','competition_champions','event_medals','personal_goals');
