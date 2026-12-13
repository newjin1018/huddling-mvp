-- S12: optional context about where a book was discovered.
alter table public.book_entries
  add column discovery_source text,
  add column source_link text,
  add constraint book_entries_discovery_source_length check (char_length(discovery_source) <= 100),
  add constraint book_entries_source_link_format check (
    source_link is null or (
      char_length(source_link) <= 500
      and source_link ~* '^https?://[^[:space:]]+$'
    )
  );

-- The owner-scoped SELECT and UPDATE RLS policies from S2 cover these columns.
