-- S10: an optional short note on a book currently being read.
alter table public.book_entries
  add column reading_note text,
  add constraint book_entries_reading_note_length check (char_length(reading_note) <= 200);

-- The existing owner-scoped SELECT/UPDATE RLS policies from S2 remain in force.
-- The server action also updates only a book owned by the caller in reading status.
