-- Meu universo geek: a personalização do perfil (tema, banner, prateleiras, personagens…).
-- Funciona antes ou depois das outras partes.
create table public.profile_styles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 32768),
  updated_at timestamptz not null default now()
);

-- Tabela fechada: só o servidor acessa, para respeitar bloqueios e perfis restritos
alter table public.profile_styles enable row level security;
revoke all on public.profile_styles from public, anon, authenticated;
grant all on public.profile_styles to service_role;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar tabela 1 e fechada true
select
  (select count(*) from information_schema.tables
    where table_schema = 'public' and table_name = 'profile_styles') as tabela,
  (select relrowsecurity from pg_class where oid = 'public.profile_styles'::regclass) as fechada;
