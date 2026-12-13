-- RLS still limits each signed-in reader to their own rows. This migration
-- also prevents a direct API INSERT from creating an already-acquired saved
-- book or supplying timestamps that drive the 20-day selection metric.
revoke insert on table public.book_entries from authenticated;

-- These are user-provided book details and the two supported registration
-- paths. The database, not the client, supplies created_at/acquired_at and
-- acquired_visit_id. Acquiring a saved book remains an owner-checked RPC.
grant insert (
  owner_id, title, author, priority, status, reason, source,
  source_item_id, origin, created_visit_id, cover_kind, spine_kind,
  finished_at, rating, reading_note, discovery_source, source_link
) on table public.book_entries to authenticated;

drop policy if exists "Owners can add their books" on public.book_entries;
create policy "Owners can add their books" on public.book_entries
  for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and acquired_at is null
    and acquired_visit_id is null
    and reading_started_at is null
    and (
      (
        origin = 'wanted' and status = 'wanted'
        and priority in ('now', 'later')
        and finished_at is null and rating is null
      )
      or (
        origin = 'direct' and status in ('acquired', 'reading', 'finished')
        and priority is null
        and (status = 'finished' or (finished_at is null and rating is null))
      )
    )
  );

-- Fail migration if a broad INSERT grant has accidentally been restored.
do $$
begin
  if not (select relrowsecurity from pg_class where oid = 'public.book_entries'::regclass)
     or has_column_privilege('authenticated', 'public.book_entries', 'created_at', 'INSERT')
     or has_column_privilege('authenticated', 'public.book_entries', 'acquired_at', 'INSERT')
     or has_column_privilege('authenticated', 'public.book_entries', 'acquired_visit_id', 'INSERT')
     or not has_column_privilege('authenticated', 'public.book_entries', 'owner_id', 'INSERT')
     or not has_column_privilege('authenticated', 'public.book_entries', 'status', 'INSERT') then
    raise exception 'Book insert privileges do not match the MVP access rules';
  end if;
end $$;
