-- S9: a past read can be added directly to the finished list.
-- No new table or column is required: book_entries already has origin,
-- finished_at, rating, acquired_at, and owner-scoped SELECT/INSERT RLS.
alter table public.book_entries
  add constraint direct_finished_has_completion check (
    origin <> 'direct' or status <> 'finished'
    or (finished_at is not null and acquired_at is null)
  );

-- Existing owner-scoped RLS policies from S2 apply to direct registrations.
-- Future direct registrations in other states are not constrained by this rule.
