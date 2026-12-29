-- Hiring mode. An employer turns a job ad into one share link. Every candidate
-- who opens the link works the same tasks, and the employer gets a ranked list.
--
-- Like every other table, these are read and written only by server routes
-- (service role) after the server has checked who is asking. Row level security
-- is on with no policies and no grants, so the data API gives nothing to the
-- browser.

-- Whether an account signed up to practise (candidate) or to hire (employer).
-- It only decides which pages the account lands on; both can use both sides.
create table public.profiles (
  user_id     text primary key references auth."user"(id) on delete cascade,
  kind        text not null default 'candidate' check (kind in ('candidate', 'employer')),
  created_at  timestamptz not null default now()
);

-- One job an employer is hiring for. role holds the workplace and the plan of
-- tasks, the same shape a candidate's own week uses.
create table public.jobs (
  id          uuid primary key default gen_random_uuid(),
  owner_id    text not null references auth."user"(id) on delete cascade,
  slug        text not null unique,
  job_ad      text not null,
  seniority   text not null default 'graduate',
  role        jsonb not null,
  total_days  int  not null default 5 check (total_days in (2, 5)),
  status      text not null default 'open' check (status in ('open', 'closed')),
  created_at  timestamptz not null default now()
);
create index jobs_owner_idx on public.jobs (owner_id, created_at desc);

-- The written tasks for each day of a job. They are written once and copied to
-- every candidate, which is what makes the comparison fair.
create table public.job_days (
  id          uuid primary key default gen_random_uuid(),
  job_id      uuid not null references public.jobs(id) on delete cascade,
  day_number  int  not null check (day_number between 1 and 5),
  plan        jsonb not null,
  created_at  timestamptz not null default now(),
  unique (job_id, day_number)
);

-- A candidate's run of a job is an ordinary simulation that points at the job.
alter table public.simulations
  add column job_id          uuid references public.jobs(id) on delete set null,
  add column total_days      int not null default 5 check (total_days between 1 and 5),
  add column candidate_name  text;
create index simulations_job_idx on public.simulations (job_id) where job_id is not null;
-- One run per candidate per job.
create unique index simulations_job_owner_key on public.simulations (job_id, owner_id) where job_id is not null;

alter table public.profiles enable row level security;
alter table public.jobs     enable row level security;
alter table public.job_days enable row level security;
revoke all on public.profiles, public.jobs, public.job_days from anon, authenticated;
