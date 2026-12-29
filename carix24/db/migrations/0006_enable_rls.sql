-- Defence in depth. Carix24 reads and writes data ONLY through its own server (a trusted database connection),
-- never through Supabase's public REST/GraphQL API. Row Level Security is therefore enabled on every table with
-- NO policies: the "anon" and "authenticated" API roles can read and write nothing, even if a key leaks.
-- The server's own connection (table owner) is not affected.
-- When you add a table in a later migration, add `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` to that migration.
-- (tests/rls.test.ts fails the build if any table is missing it.)
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM authenticated;
  END IF;
END $$;
