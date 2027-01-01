-- Notificações, identificador externo dos títulos e união de títulos repetidos.
-- Rodar uma vez, depois das partes 1, 3, 6, 7, 9 e 10. Ou roda tudo, ou não muda nada.
begin;

-- 1) CATÁLOGO -------------------------------------------------------------------------------
-- external_id: o item do título na Wikidata ("wikidata:Q..."). Um item, um título só.
alter table public.titles add column external_id text
  check (external_id ~ '^[a-z]+:[A-Za-z0-9._-]{1,60}$');
alter table public.titles add column released_on date;
create unique index titles_external_id_key on public.titles (external_id)
  where external_id is not null;

-- Junta um título repetido em outro, sem perder o que as pessoas registraram.
create schema if not exists private;
create or replace function private.merge_titles(old_id text, new_id text) returns text
language plpgsql set search_path = '' as $$
declare
  link record;
  r record;
begin
  if old_id = new_id
    or not exists (select 1 from public.titles where id = old_id)
    or not exists (select 1 from public.titles where id = new_id) then
    return old_id || ': nada a juntar';
  end if;

  -- Quem tinha os dois na biblioteca fica com um só, completado com o que faltava
  update public.library_entries k set
      status = case when o.status in ('Concluído', 'Assistido') then o.status
        else coalesce(k.status, o.status) end,
      rating = coalesce(k.rating, o.rating),
      favorite = k.favorite or o.favorite,
      platform = coalesce(k.platform, o.platform),
      season = coalesce(k.season, o.season),
      episode = case when k.season is null then o.episode else k.episode end,
      updated_at = greatest(k.updated_at, o.updated_at)
    from public.library_entries o
    where k.title_id = new_id and o.title_id = old_id and o.user_id = k.user_id;

  -- Votos dos clubes apontam para a opção da votação: a opção nova entra antes
  insert into public.club_poll_options (poll_id, title_id, added_at)
    select poll_id, new_id, added_at from public.club_poll_options where title_id = old_id
    on conflict do nothing;
  update public.club_votes set title_id = new_id where title_id = old_id;
  delete from public.club_poll_options where title_id = old_id;

  -- Todas as tabelas que apontam para o título
  for link in
    select c.conrelid::regclass as tab, a.attname as col
    from pg_catalog.pg_constraint c
    join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f' and c.confrelid = 'public.titles'::regclass
      and cardinality(c.conkey) = 1
  loop
    for r in execute format('select ctid as at from %s where %I = $1', link.tab, link.col)
      using old_id
    loop
      begin
        execute format('update %s set %I = $1 where ctid = $2', link.tab, link.col)
          using new_id, r.at;
      exception when unique_violation then
        execute format('delete from %s where ctid = $1', link.tab) using r.at;
      end;
    end loop;
  end loop;

  -- As atividades também usam o título como referência; a repetida sai
  delete from public.activities a
    where (a.ref = old_id or starts_with(a.ref, old_id || ':')) and exists (
      select 1 from public.activities b where b.user_id = a.user_id and b.kind = a.kind
        and b.ref = new_id || substr(a.ref, length(old_id) + 1));
  update public.activities set ref = new_id || substr(ref, length(old_id) + 1)
    where ref = old_id or starts_with(ref, old_id || ':');

  -- Lugares que guardam o título dentro de um texto: tier lists, fandoms do perfil e Arcade
  update public.tier_lists set rows = replace(rows::text, to_json(old_id)::text, to_json(new_id)::text)::jsonb
    where strpos(rows::text, to_json(old_id)::text) > 0;
  update public.profile_styles
    set data = replace(data::text, to_json(old_id)::text, to_json(new_id)::text)::jsonb
    where strpos(data::text, to_json(old_id)::text) > 0;
  update public.profile_styles s set data = jsonb_set(s.data, '{fandoms}',
      (select jsonb_agg(f.v order by f.n) from
        (select v, min(n) as n from jsonb_array_elements(s.data->'fandoms') with ordinality as e(v, n) group by v) f))
    where jsonb_typeof(s.data->'fandoms') = 'array' and s.data->'fandoms' @> to_jsonb(new_id);
  update public.arcade_rounds
    set questions = replace(questions::text, to_json(old_id)::text, to_json(new_id)::text)::jsonb
    where strpos(questions::text, to_json(old_id)::text) > 0;

  update public.titles k set
      genres = (select array_agg(distinct g) from unnest(k.genres || o.genres) g),
      synopsis = case when k.synopsis = '' then o.synopsis else k.synopsis end,
      year = case when k.year = 0 then o.year else k.year end,
      info = case when o.info ~ '^(Plataforma de referência|Onde assistir): ' then o.info else k.info end
    from public.titles o where k.id = new_id and o.id = old_id;
  delete from public.titles where id = old_id;
  return old_id || ' foi para ' || new_id;
end $$;
revoke all on function private.merge_titles(text, text) from public, anon, authenticated;

-- UNIOES
select private.merge_titles('baldur-s-gate-3', 'baldurs-gate-3');
select private.merge_titles('o-urso', 'the-bear');

-- 2) NOTIFICAÇÕES ---------------------------------------------------------------------------
-- "ref" identifica o acontecimento (não repete, e some se ele for desfeito); "place" é onde abre.
-- actor_id aponta para auth.users para haver um caminho só até profiles.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('seguiu','curtiu_post','comentou_post','curtiu_atividade',
    'comentou_atividade','comentou_tier','diario','clube','desafio','indicou')),
  ref text not null,
  place text not null default '',
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, kind, ref)
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_actor_idx on public.notifications (actor_id);

alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant all on public.notifications to service_role;

create or replace function private.notify_person() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb;
  who uuid;    -- quem recebe
  actor uuid;  -- quem fez
  what text;
  key text;
  place text := '';
begin
  if tg_op = 'DELETE' then r := to_jsonb(old); else r := to_jsonb(new); end if;
  case tg_table_name
    when 'follows' then
      what := 'seguiu'; actor := (r->>'follower_id')::uuid; who := (r->>'following_id')::uuid;
      key := r->>'follower_id';
    when 'post_likes' then
      what := 'curtiu_post'; actor := (r->>'user_id')::uuid; place := r->>'post_id';
      key := (r->>'post_id') || ':' || (r->>'user_id');
      select p.user_id into who from public.posts p where p.id = (r->>'post_id')::uuid;
    when 'comments' then
      what := 'comentou_post'; actor := (r->>'user_id')::uuid; place := r->>'post_id';
      key := r->>'id';
      select p.user_id into who from public.posts p where p.id = (r->>'post_id')::uuid;
    when 'activity_likes' then
      what := 'curtiu_atividade'; actor := (r->>'user_id')::uuid; place := r->>'activity_id';
      key := (r->>'activity_id') || ':' || (r->>'user_id');
      select a.user_id into who from public.activities a where a.id = (r->>'activity_id')::uuid;
    when 'activity_comments' then
      what := 'comentou_atividade'; actor := (r->>'user_id')::uuid; place := r->>'activity_id';
      key := r->>'id';
      select a.user_id into who from public.activities a where a.id = (r->>'activity_id')::uuid;
    when 'tier_list_comments' then
      what := 'comentou_tier'; actor := (r->>'user_id')::uuid; place := r->>'tier_list_id';
      key := r->>'id';
      select t.user_id into who from public.tier_lists t where t.id = (r->>'tier_list_id')::uuid;
    when 'diary_followers' then
      what := 'diario'; actor := (r->>'user_id')::uuid; place := r->>'diary_id';
      key := (r->>'diary_id') || ':' || (r->>'user_id');
      select d.user_id into who from public.diaries d where d.id = (r->>'diary_id')::uuid;
    when 'group_members' then
      what := 'clube'; actor := (r->>'added_by')::uuid; who := (r->>'user_id')::uuid;
      place := r->>'group_id'; key := r->>'group_id';
    when 'arcade_duels' then
      what := 'desafio'; actor := (r->>'challenger_id')::uuid; who := (r->>'opponent_id')::uuid;
      place := r->>'id'; key := r->>'id';
    when 'recommendations' then
      what := 'indicou'; actor := (r->>'from_user')::uuid; who := (r->>'to_user')::uuid;
      place := r->>'title_id'; key := r->>'id';
  end case;

  if tg_op = 'DELETE' then
    -- O dono do conteúdo pode já ter sumido junto: "kind" e "ref" bastam para achar o aviso
    delete from public.notifications n
      where n.kind = what and n.ref = key and (who is null or n.user_id = who);
  elsif who is not null and actor is not null and who <> actor then
    insert into public.notifications (user_id, actor_id, kind, ref, place)
      values (who, actor, what, key, place) on conflict do nothing;
  end if;
  return null;
exception when others then
  -- Um aviso nunca pode impedir alguém de curtir, comentar ou seguir.
  raise warning 'notifications: %', sqlerrm;
  return null;
end $$;
revoke all on function private.notify_person() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['follows','post_likes','comments','activity_likes','activity_comments',
    'tier_list_comments','diary_followers','group_members','arcade_duels','recommendations'] loop
    execute format('create trigger %I after insert or delete on public.%I
      for each row execute function private.notify_person()', t || '_notify', t);
  end loop;
end $$;

-- Para a central não começar vazia: o que aconteceu nos últimos 30 dias e tem data
insert into public.notifications (user_id, actor_id, kind, ref, place, created_at)
  select * from (
    select p.user_id, c.user_id as actor, 'comentou_post', c.id::text, p.id::text, c.created_at
      from public.comments c join public.posts p on p.id = c.post_id
    union all
    select a.user_id, c.user_id, 'comentou_atividade', c.id::text, a.id::text, c.created_at
      from public.activity_comments c join public.activities a on a.id = c.activity_id
    union all
    select t.user_id, c.user_id, 'comentou_tier', c.id::text, t.id::text, c.created_at
      from public.tier_list_comments c join public.tier_lists t on t.id = c.tier_list_id
    union all
    select m.user_id, m.added_by, 'clube', m.group_id::text, m.group_id::text, m.joined_at
      from public.group_members m
    union all
    select d.opponent_id, d.challenger_id, 'desafio', d.id::text, d.id::text, d.created_at
      from public.arcade_duels d
    union all
    select r.to_user, r.from_user, 'indicou', r.id::text, r.title_id, r.created_at
      from public.recommendations r
  ) x (user_id, actor, kind, ref, place, created_at)
  where actor is not null and actor <> user_id and created_at > now() - interval '30 days'
    and exists (select 1 from auth.users u where u.id = actor)
  on conflict do nothing;

commit;
notify pgrst, 'reload schema';

-- Conferência: gatilhos 10, repetidos 0. "mesmo_nome" lista títulos do mesmo tipo com nome igual.
select
  (select count(*) from pg_trigger where tgname like '%\_notify') as gatilhos,
  (select count(*) from public.titles where id in ('baldur-s-gate-3','o-urso')) as repetidos,
  (select count(*) from public.notifications) as avisos,
  (select string_agg(ids, '; ') from (
    select string_agg(id, ' = ' order by id) as ids from public.titles
    group by kind, lower(regexp_replace(name, '[^[:alnum:]]', '', 'g')) having count(*) > 1) d) as mesmo_nome;
