-- S4: keep each later-to-now change as a separate, owner-scoped event.
create table public.book_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  book_entry_id uuid not null references public.book_entries(id) on delete cascade,
  kind text not null check (kind = 'later_to_now'),
  occurred_at timestamptz not null default now(),
  visit_id uuid not null
);

create index book_events_owner_kind_time_idx
  on public.book_events(owner_id, kind, occurred_at desc);

alter table public.book_events enable row level security;

create policy "Owners can read their book events" on public.book_events
  for select to authenticated using ((select auth.uid()) = owner_id);

revoke all on public.book_events from anon, authenticated;
grant select on public.book_events to authenticated;

-- One transaction changes the priority and records an event only for later -> now.
-- Direct table writes cannot forge events. The function checks the caller's UID
-- because SECURITY DEFINER can bypass row-level policies.
create function public.set_book_priority(
  p_book_id uuid,
  p_new_priority text,
  p_visit_id uuid
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_old_priority text;
begin
  if v_owner_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if p_new_priority not in ('now', 'later') or p_new_priority is null or p_visit_id is null then
    raise exception 'invalid_priority_change' using errcode = '22023';
  end if;

  select priority into v_old_priority
  from public.book_entries
  where id = p_book_id and owner_id = v_owner_id and status = 'wanted'
  for update;

  if not found then
    raise exception 'book_not_available' using errcode = 'P0001';
  end if;
  if v_old_priority = p_new_priority then
    raise exception 'priority_unchanged' using errcode = 'P0001';
  end if;

  update public.book_entries
  set priority = p_new_priority
  where id = p_book_id and owner_id = v_owner_id and status = 'wanted';

  if v_old_priority = 'later' and p_new_priority = 'now' then
    insert into public.book_events (owner_id, book_entry_id, kind, visit_id)
    values (v_owner_id, p_book_id, 'later_to_now', p_visit_id);
  end if;
end;
$$;

revoke all on function public.set_book_priority(uuid, text, uuid) from public, anon;
grant execute on function public.set_book_priority(uuid, text, uuid) to authenticated;
