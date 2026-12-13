-- S6: the first time a user starts reading an acquired book.
alter table public.book_entries
  add column reading_started_at timestamptz;

-- Existing owner-scoped SELECT/UPDATE RLS policies continue to protect this
-- table. The function additionally checks the caller, owner, and old status.
create function public.start_reading_book(p_book_id uuid)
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
  if p_book_id is null then
    raise exception 'invalid_book' using errcode = '22023';
  end if;

  update public.book_entries
  set status = 'reading', reading_started_at = now()
  where id = p_book_id and owner_id = v_owner_id and status = 'acquired';

  if not found then
    raise exception 'book_not_available' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.start_reading_book(uuid) from public, anon;
grant execute on function public.start_reading_book(uuid) to authenticated;
