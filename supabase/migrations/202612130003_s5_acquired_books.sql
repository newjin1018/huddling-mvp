-- S5: record the first time a saved book is moved into the acquired list.
alter table public.book_entries
  add column acquired_at timestamptz,
  add column acquired_visit_id uuid;

-- The existing owner SELECT/UPDATE policies still apply to book_entries.
-- This function also checks the caller and the wanted status atomically, so a
-- repeated request cannot overwrite the first acquisition time or visit ID.
create function public.acquire_wanted_book(p_book_id uuid, p_visit_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
begin
  if v_owner_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if p_book_id is null or p_visit_id is null then
    raise exception 'invalid_acquisition' using errcode = '22023';
  end if;

  update public.book_entries
  set status = 'acquired',
      acquired_at = now(),
      acquired_visit_id = p_visit_id
  where id = p_book_id and owner_id = v_owner_id and status = 'wanted';

  if not found then
    raise exception 'book_not_available' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.acquire_wanted_book(uuid, uuid) from public, anon;
grant execute on function public.acquire_wanted_book(uuid, uuid) to authenticated;

-- Metric rule: among each owner's origin='wanted' books, use the earliest
-- created_at as day zero. Count an owner at most once if their earliest
-- acquired_at is within 20 days of that first save. Compare that book's
-- acquired_visit_id to its created_visit_id for same-visit vs return-visit.
-- Direct registrations have origin='direct' and do not enter this metric.
