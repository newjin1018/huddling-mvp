-- S8: manually entered books use clearly labeled example cover and spine images.
alter table public.book_entries
  add column cover_kind text check (cover_kind in ('example')),
  add column spine_kind text check (spine_kind in ('example')),
  add constraint manual_requires_example_images check (
    source <> 'manual' or (coalesce(cover_kind, '') = 'example' and coalesce(spine_kind, '') = 'example')
  );

-- The owner-scoped SELECT/INSERT/UPDATE RLS policies from S2 remain in force.
-- For manual books, title and author are already required by S2's
-- manual_requires_book_details constraint; this migration adds image labeling.
