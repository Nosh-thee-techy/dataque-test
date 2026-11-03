-- Local / Docker only. On a real Supabase project auth.users and auth.uid()
-- already exist, so this block must not replace them. Re-runnable.

CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.users (
    id uuid PRIMARY KEY,
    email text UNIQUE,
    encrypted_password text,
    created_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'auth' AND p.proname = 'uid'
    ) THEN
        CREATE FUNCTION auth.uid()
        RETURNS uuid
        LANGUAGE sql
        STABLE
        AS $fn$
            SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
        $fn$;
    END IF;
END $$;
