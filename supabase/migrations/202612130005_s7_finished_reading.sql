-- S7: save a finished book with an optional whole-number rating.
alter table public.book_entries
  add column finished_at timestamptz,
  add column rating integer,
  add constraint book_entries_rating_1_to_5 check (rating is null or rating between 1 and 5);

-- Existing owner-scoped SELECT/UPDATE RLS policies remain in force. This
-- SECURITY DEFINER function checks auth.uid(), owner and current status.
create function public.finish_reading_book(p_book_id uuid, p_rating integer)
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
    raise exception 'invalid_completion' using errcode = '22023';
  end if;

  update public.book_entries
  set status = 'finished', finished_at = now(), rating = p_rating
  where id = p_book_id and owner_id = v_owner_id and status = 'reading';

  if not found then
    raise exception 'book_not_available' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.finish_reading_book(uuid, integer) from public, anon;
grant execute on function public.finish_reading_book(uuid, integer) to authenticated;
