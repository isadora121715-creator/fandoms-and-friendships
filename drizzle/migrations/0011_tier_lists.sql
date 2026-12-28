-- Tier lists, top 5 e top 10, com comentários. Funciona antes ou depois da parte 1.
create table public.tier_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  kind text not null check (kind in ('serie','filme','jogo','personagem')),
  title_id text references public.titles(id) on delete cascade,
  format text not null check (format in ('tier','top5','top10')),
  rows jsonb not null check (jsonb_typeof(rows) = 'array' and octet_length(rows::text) <= 80000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'personagem') = (title_id is not null))
);
create index tier_lists_user_idx on public.tier_lists (user_id, updated_at desc);
create index tier_lists_title_idx on public.tier_lists (title_id, updated_at desc);

create table public.tier_list_comments (
  id uuid primary key default gen_random_uuid(),
  tier_list_id uuid not null references public.tier_lists(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index tier_list_comments_list_idx on public.tier_list_comments (tier_list_id, created_at);

-- Tabelas fechadas: só o servidor acessa
alter table public.tier_lists enable row level security;
alter table public.tier_list_comments enable row level security;
revoke all on public.tier_lists, public.tier_list_comments from public, anon, authenticated;
grant all on public.tier_lists, public.tier_list_comments to service_role;

-- Se a parte 1 já foi aplicada, aceita denúncias de tier lists e de seus comentários
do $$
begin
  if exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'content_reports' and column_name = 'kind') then
    alter table public.content_reports drop constraint if exists content_reports_kind_check;
    alter table public.content_reports add constraint content_reports_kind_check
      check (kind in ('perfil','post','comentario','episodio','mensagem','grupo','lista','tierlist','tiercoment'));
  end if;
end $$;
