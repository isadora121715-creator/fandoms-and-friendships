-- Privacidade, moderação e mensagens diretas. Pedir à Lovable para aplicar como migração, sem mudar nada.
-- 1. Privacidade
create table public.privacy_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  profile_visibility text not null default 'todos' check (profile_visibility in ('todos','sigo','ninguem')),
  dm_from text not null default 'sigo' check (dm_from in ('todos','sigo','ninguem')),
  group_add text not null default 'todos' check (group_add in ('todos','sigo','ninguem')),
  discoverable boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 2. Moderação
create table public.moderators (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.content_reports
  add column kind text not null default 'post' check (kind in ('perfil','post','comentario','episodio','mensagem','grupo','lista','tierlist','tiercoment')),
  add column target_id text,
  add column context text not null default '' check (char_length(context) <= 2000),
  add column status text not null default 'aberta' check (status in ('aberta','resolvida')),
  add column resolved_by uuid references public.profiles(id) on delete set null,
  add column resolved_at timestamptz;
create index content_reports_status_idx on public.content_reports (status, created_at desc);
revoke insert on public.content_reports from authenticated;
grant insert (reporter_id, post_id, reported_user_id, reason) on public.content_reports to authenticated;

-- 3. Mensagens diretas
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  a_read_at timestamptz not null default now(),
  b_read_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index conversations_user_b_idx on public.conversations (user_b);
create table public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  title_id text references public.titles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index direct_messages_conversation_idx on public.direct_messages (conversation_id, created_at);

-- 4. Tabelas fechadas: só o servidor acessa
alter table public.privacy_settings enable row level security;
alter table public.moderators enable row level security;
alter table public.conversations enable row level security;
alter table public.direct_messages enable row level security;
revoke all on public.privacy_settings, public.moderators, public.conversations, public.direct_messages from public, anon, authenticated;
grant all on public.privacy_settings, public.moderators, public.conversations, public.direct_messages to service_role;

-- 5. Quem está escondido de quem está logado
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create function private.blocked_me() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select blocker_id from public.user_blocks where blocked_id = (select auth.uid())
$$;
create function private.blocked_people() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select blocker_id from public.user_blocks where blocked_id = (select auth.uid())
  union
  select blocked_id from public.user_blocks where blocker_id = (select auth.uid())
$$;
create function private.hidden_people() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select private.blocked_people()
  union
  select s.user_id from public.privacy_settings s
  where s.user_id <> (select auth.uid())
    and (s.profile_visibility = 'ninguem'
      or (s.profile_visibility = 'sigo' and not exists (
        select 1 from public.follows f
        where f.follower_id = s.user_id and f.following_id = (select auth.uid()))))
$$;
revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;

-- 6. Regras de leitura e escrita
drop policy "profiles readable" on public.profiles;
create policy "profiles readable" on public.profiles for select to authenticated
  using (id <> all (array(select private.blocked_me())));

drop policy "library readable" on public.library_entries;
create policy "library readable" on public.library_entries for select to authenticated
  using (user_id <> all (array(select private.hidden_people())));

drop policy "posts readable" on public.posts;
create policy "posts readable" on public.posts for select to authenticated
  using (user_id <> all (array(select private.hidden_people())));

drop policy "comments read" on public.comments;
create policy "comments read" on public.comments for select to authenticated
  using (user_id <> all (array(select private.blocked_people()))
    and exists (select 1 from public.posts p where p.id = post_id));
drop policy "comments own" on public.comments;
create policy "comments own" on public.comments for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.posts p where p.id = post_id));

drop policy "likes own" on public.post_likes;
create policy "likes own" on public.post_likes for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.posts p where p.id = post_id));

drop policy "follows own" on public.follows;
create policy "follows own" on public.follows for insert to authenticated
  with check ((select auth.uid()) = follower_id
    and following_id <> all (array(select private.blocked_people())));

drop policy "recs send" on public.recommendations;
create policy "recs send" on public.recommendations for insert to authenticated
  with check ((select auth.uid()) = from_user
    and to_user <> all (array(select private.blocked_people())));
drop policy "recs read" on public.recommendations;
create policy "recs read" on public.recommendations for select to authenticated
  using (((select auth.uid()) = from_user or (select auth.uid()) = to_user)
    and from_user <> all (array(select private.blocked_people())));

-- 7. Bloquear desfaz o "seguir" dos dois lados
create function private.after_block() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.follows
  where (follower_id = new.blocker_id and following_id = new.blocked_id)
     or (follower_id = new.blocked_id and following_id = new.blocker_id);
  return new;
end $$;
revoke all on function private.after_block() from public, anon, authenticated;
create trigger user_blocks_after_insert after insert on public.user_blocks
  for each row execute function private.after_block();
