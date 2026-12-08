-- Read-only database regression checks; every result must be true.
SELECT 'three group tables exist' AS rule, count(*) = 3 AS passed
FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('groups', 'group_members', 'group_messages')
UNION ALL
SELECT 'RLS enabled and no policies', count(*) = 3 AND bool_and(c.relrowsecurity AND NOT EXISTS (
  SELECT 1 FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = c.relname
))
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname IN ('groups', 'group_members', 'group_messages')
UNION ALL
SELECT 'no anon or authenticated privileges', count(*) = 3 AND bool_and(
  NOT has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
  AND NOT has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
)
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname IN ('groups', 'group_members', 'group_messages')
UNION ALL
SELECT 'service_role has all privileges', count(*) = 21 AND bool_and(has_table_privilege('service_role', 'public.' || t, p))
FROM unnest(ARRAY['groups', 'group_members', 'group_messages']) t
CROSS JOIN unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) p
UNION ALL
SELECT 'group names require 1 to 60 characters', EXISTS (
  SELECT 1 FROM pg_constraint WHERE conrelid = 'public.groups'::regclass AND contype = 'c'
  AND pg_get_constraintdef(oid) = 'CHECK (((char_length(name) >= 1) AND (char_length(name) <= 60)))'
)
UNION ALL
SELECT 'messages require 1 to 2000 characters', EXISTS (
  SELECT 1 FROM pg_constraint WHERE conrelid = 'public.group_messages'::regclass AND contype = 'c'
  AND pg_get_constraintdef(oid) = 'CHECK (((char_length(body) >= 1) AND (char_length(body) <= 2000)))'
)
UNION ALL
SELECT 'membership is unique by group and user', EXISTS (
  SELECT 1 FROM pg_constraint WHERE conrelid = 'public.group_members'::regclass AND contype = 'p'
  AND pg_get_constraintdef(oid) = 'PRIMARY KEY (group_id, user_id)'
)
UNION ALL
SELECT 'messages indexed by group and creation time', EXISTS (
  SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'group_messages'
  AND indexdef LIKE '%(group_id, created_at)'
);