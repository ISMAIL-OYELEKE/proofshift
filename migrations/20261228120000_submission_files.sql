-- File hand-in: a submission can carry up to 3 files (screenshots, PDF, Word,
-- Excel, code, or any other format). Metadata lives on the submission so pages
-- can list files without loading their bytes; the bytes live in their own table,
-- readable only by the server (service role), like every other write path.

alter table public.submissions
  add column files jsonb not null default '[]'::jsonb;

create table public.submission_files (
  id             uuid primary key default gen_random_uuid(),
  submission_id  uuid not null references public.submissions(id) on delete cascade,
  owner_id       text not null references auth."user"(id) on delete cascade,
  name           text not null,
  media_type     text not null,
  size_bytes     int  not null,
  sha256         text not null,
  data           text not null,
  created_at     timestamptz not null default now()
);
create index submission_files_submission_idx on public.submission_files (submission_id);
create index submission_files_owner_idx on public.submission_files (owner_id);

alter table public.submission_files enable row level security;
-- No policies and no grants: only server routes (service role) read or write it.
