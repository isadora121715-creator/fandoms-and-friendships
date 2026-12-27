-- Read-only database regression checks; every result must be true.
SELECT 'two list tables exist' AS rule, count(*) = 2 AS passed
FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('lists', 'list_items')
UNION ALL
SELECT 'RLS enabled and no policies', count(*) = 2 AND bool_and(c.relrowsecurity AND NOT EXISTS (
  SELECT 1 FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = c.relname
))
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname IN ('lists', 'list_items')
UNION ALL
SELECT 'no anon or authenticated privileges', count(*) = 2 AND bool_and(
  NOT has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
  AND NOT has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
)
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname IN ('lists', 'list_items')
UNION ALL
SELECT 'service_role has all privileges', count(*) = 14 AND bool_and(has_table_privilege('service_role', 'public.' || t, p))
FROM unnest(ARRAY['lists', 'list_items']) t
CROSS JOIN unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) p
UNION ALL
SELECT 'list names require 1 to 80 characters', EXISTS (
  SELECT 1 FROM pg_constraint WHERE conrelid = 'public.lists'::regclass AND contype = 'c'
  AND pg_get_constraintdef(oid) = 'CHECK (((char_length(name) >= 1) AND (char_length(name) <= 80)))'
)
UNION ALL
SELECT 'descriptions take at most 300 characters', EXISTS (
  SELECT 1 FROM pg_constraint WHERE conrelid = 'public.lists'::regclass AND contype = 'c'
  AND pg_get_constraintdef(oid) = 'CHECK ((char_length(description) <= 300))'
)
UNION ALL
SELECT 'lists are private by default', EXISTS (
  SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'lists'
  AND column_name = 'is_public' AND column_default = 'false' AND is_nullable = 'NO'
)
UNION ALL
SELECT 'a title appears once per list', EXISTS (
  SELECT 1 FROM pg_constraint WHERE conrelid = 'public.list_items'::regclass AND contype = 'p'
  AND pg_get_constraintdef(oid) = 'PRIMARY KEY (list_id, title_id)'
)
UNION ALL
SELECT 'lists indexed by owner and update time', EXISTS (
  SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'lists'
  AND indexdef LIKE '%(user_id, updated_at)'
);
