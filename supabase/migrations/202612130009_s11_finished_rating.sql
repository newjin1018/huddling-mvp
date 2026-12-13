-- S11: change only the optional rating of an already finished book.
-- The rating column and 1..5 constraint were created in S7. Existing owner
-- SELECT/UPDATE RLS policies remain in force; this function also checks the
-- caller, owner, and finished status atomically.
create function public.set_finished_rating(p_book_id uuid, p_rating integer)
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
  if p_book_id is null or (p_rating is not null and p_rating not between 1 and 5) then
    raise exception 'invalid_rating' using errcode = '22023';
  end if;

  update public.book_entries
  set rating = p_rating
  where id = p_book_id and owner_id = v_owner_id and status = 'finished';

  if not found then
    raise exception 'book_not_available' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.set_finished_rating(uuid, integer) from public, anon;
grant execute on function public.set_finished_rating(uuid, integer) to authenticated;
