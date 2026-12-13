-- Keep the existing owner-only RLS policies. RLS limits rows, while column
-- privileges prevent a signed-in client from rewriting status/metric fields.
-- Status, priority, and rating changes continue through the existing RPCs.
revoke update on table public.book_entries from authenticated;

-- These are the only direct updates currently used by the app. The existing
-- "Owners can update their books" policy still checks owner_id for each row.
grant update (reading_note, discovery_source, source_link)
  on table public.book_entries to authenticated;

-- Fail the migration if a future or manually-added broad grant remains.
do $$
begin
  if not (select relrowsecurity from pg_class where oid = 'public.book_entries'::regclass)
     or not (select relrowsecurity from pg_class where oid = 'public.book_events'::regclass)
     or has_column_privilege('authenticated', 'public.book_entries', 'status', 'UPDATE')
     or has_column_privilege('authenticated', 'public.book_entries', 'created_at', 'UPDATE')
     or not has_column_privilege('authenticated', 'public.book_entries', 'reading_note', 'UPDATE')
     or not has_column_privilege('authenticated', 'public.book_entries', 'discovery_source', 'UPDATE')
     or not has_column_privilege('authenticated', 'public.book_entries', 'source_link', 'UPDATE') then
    raise exception 'Book RLS or column privileges do not match the MVP access rules';
  end if;
end $$;
