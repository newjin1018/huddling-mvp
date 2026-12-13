-- S2: a user's durable choice and the YES24 identifier only.
-- YES24 titles, authors, image URLs, and product URLs are fetched when shown,
-- rather than permanently copied into this table.
create table if not exists public.book_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text,
  author text,
  priority text check (priority in ('now', 'later')),
  status text not null default 'wanted' check (status in ('wanted', 'acquired', 'reading', 'finished')),
  reason text check (char_length(reason) <= 300),
  source text not null check (source in ('yes24', 'manual')),
  source_item_id text,
  origin text not null default 'wanted' check (origin in ('wanted', 'direct')),
  created_at timestamptz not null default now(),
  created_visit_id uuid not null,
  constraint wanted_requires_priority check (status <> 'wanted' or priority is not null),
  constraint yes24_requires_item_id check (source <> 'yes24' or source_item_id ~ '^[0-9]{1,18}$'),
  constraint manual_requires_book_details check (source <> 'manual' or (nullif(trim(title), '') is not null and nullif(trim(author), '') is not null))
);

create unique index if not exists book_entries_owner_yes24_item_unique
  on public.book_entries(owner_id, source_item_id)
  where source = 'yes24';
create index if not exists book_entries_owner_status_created_idx
  on public.book_entries(owner_id, status, created_at desc);

alter table public.book_entries enable row level security;

create policy "Owners can read their books" on public.book_entries
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Owners can add their books" on public.book_entries
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Owners can update their books" on public.book_entries
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

grant select, insert, update on public.book_entries to authenticated;
