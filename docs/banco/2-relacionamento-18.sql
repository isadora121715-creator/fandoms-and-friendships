-- Área de relacionamento 18+. Aplicar depois da parte 1: criar estas tabelas liga a área no site.
create table public.birth_dates (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  birth_date date not null check (birth_date > date '1900-01-01'),
  created_at timestamptz not null default now()
);
create table public.dating_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  active boolean not null default true,
  about text not null default '' check (char_length(about) <= 300),
  gender text not null check (gender in ('mulher','homem','nao-binario','outro')),
  interested_in text[] not null check (cardinality(interested_in) between 1 and 4
    and interested_in <@ array['mulher','homem','nao-binario','outro']),
  min_age int not null default 18 check (min_age >= 18),
  max_age int not null default 99 check (max_age <= 120),
  updated_at timestamptz not null default now(),
  check (min_age <= max_age)
);
create table public.dating_choices (
  from_user uuid not null references public.profiles(id) on delete cascade,
  to_user uuid not null references public.profiles(id) on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (from_user, to_user),
  check (from_user <> to_user)
);
create index dating_choices_to_user_idx on public.dating_choices (to_user);

alter table public.birth_dates enable row level security;
alter table public.dating_profiles enable row level security;
alter table public.dating_choices enable row level security;
revoke all on public.birth_dates, public.dating_profiles, public.dating_choices from public, anon, authenticated;
grant all on public.birth_dates, public.dating_profiles, public.dating_choices to service_role;
