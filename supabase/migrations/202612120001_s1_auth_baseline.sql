-- S1 uses Supabase-managed auth.users(id, email). No public profile table is created.
-- The auth schema is not exposed by Supabase's Data API. Book data and its
-- owner_id-based RLS policies will be created in S2, not in this slice.
-- Run this migration to verify the managed auth table exists; it makes no changes
-- to Supabase's internal auth schema or RLS policies.
do $$
begin
  if to_regclass('auth.users') is null then
    raise exception 'Supabase Auth table auth.users is missing';
  end if;
end $$;

-- Read-only verification of the table and the current access boundary.
-- Supabase Auth manages this schema; S1 never grants direct API access to it.
select
  n.nspname as schema_name,
  c.relname as table_name,
  c.relrowsecurity as row_level_security_enabled,
  has_schema_privilege('anon', 'auth', 'USAGE') as anon_schema_usage,
  has_schema_privilege('authenticated', 'auth', 'USAGE') as authenticated_schema_usage
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'auth' and c.relname = 'users';
