-- 1. Create the user
CREATE USER auth_svc WITH PASSWORD 'a-strong-password';
-- 2. Grant connect on the database (replace <your_db> with your actual database name,
--    e.g. "postgres" on Supabase / "myapp" on a self-hosted cluster)
GRANT CONNECT ON DATABASE <your_db> TO auth_svc;
-- 3. Grant usage + create on the schema (DDL + DML access, scoped to better_auth only)
GRANT USAGE, CREATE ON SCHEMA better_auth TO auth_svc;
-- 4. Grant DML on all current tables
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA better_auth TO auth_svc;
-- 5. Grant usage on current sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA better_auth TO auth_svc;
-- 6. Ensure future tables/sequences created by migrations are also accessible
ALTER DEFAULT PRIVILEGES IN SCHEMA better_auth
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO auth_svc;
ALTER DEFAULT PRIVILEGES IN SCHEMA better_auth
    GRANT USAGE, SELECT ON SEQUENCES TO auth_svc;
