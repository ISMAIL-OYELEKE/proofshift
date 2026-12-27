-- ProofShift schema.
-- Users can only READ their own rows. Every write happens in server code with the
-- service role, after the server has checked who the user is. That keeps AI scores and
-- proof pages trustworthy: nobody can edit their own review through the Data API.

create table public.simulations (
  id            uuid primary key default gen_random_uuid(),
  owner_id      text not null references auth."user"(id) on delete cascade,
  job_ad        text not null,
  seniority     text not null default 'graduate',
  role          jsonb not null,
  status        text not null default 'active' check (status in ('active', 'completed')),
  current_day   int  not null default 1 check (current_day between 1 and 5),
  final_review  jsonb,
  created_at    timestamptz not null default now()
);
create index simulations_owner_idx on public.simulations (owner_id, created_at desc);

create table public.days (
  id             uuid primary key default gen_random_uuid(),
  owner_id       text not null references auth."user"(id) on delete cascade,
  simulation_id  uuid not null references public.simulations(id) on delete cascade,
  day_number     int  not null check (day_number between 1 and 5),
  focus          text not null,
  manager_brief  text not null,
  created_at     timestamptz not null default now(),
  unique (simulation_id, day_number)
);
create index days_owner_idx on public.days (owner_id);

create table public.tasks (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           text not null references auth."user"(id) on delete cascade,
  simulation_id      uuid not null references public.simulations(id) on delete cascade,
  day_id             uuid not null references public.days(id) on delete cascade,
  position           int  not null,
  title              text not null,
  scenario           text not null,
  deliverable        text not null,
  skills             jsonb not null default '[]'::jsonb,
  rubric             jsonb not null default '[]'::jsonb,
  estimated_minutes  int  not null default 30,
  status             text not null default 'open' check (status in ('open', 'reviewed')),
  created_at         timestamptz not null default now()
);
create index tasks_owner_idx on public.tasks (owner_id);
create index tasks_day_idx on public.tasks (day_id, position);

create table public.submissions (
  id             uuid primary key default gen_random_uuid(),
  owner_id       text not null references auth."user"(id) on delete cascade,
  simulation_id  uuid not null references public.simulations(id) on delete cascade,
  task_id        uuid not null references public.tasks(id) on delete cascade,
  attempt        int  not null default 1,
  content        text not null,
  review         jsonb,
  score          int,
  created_at     timestamptz not null default now()
);
create index submissions_owner_idx on public.submissions (owner_id);
create index submissions_task_idx on public.submissions (task_id, attempt);

create table public.messages (
  id             uuid primary key default gen_random_uuid(),
  owner_id       text not null references auth."user"(id) on delete cascade,
  simulation_id  uuid not null references public.simulations(id) on delete cascade,
  task_id        uuid references public.tasks(id) on delete cascade,
  sender         text not null check (sender in ('user', 'manager')),
  content        text not null,
  created_at     timestamptz not null default now()
);
create index messages_owner_idx on public.messages (owner_id);
create index messages_task_idx on public.messages (task_id, created_at);

create table public.proofs (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           text not null references auth."user"(id) on delete cascade,
  simulation_id      uuid not null unique references public.simulations(id) on delete cascade,
  slug               text not null unique,
  verification_code  text not null,
  snapshot           jsonb not null,
  published          boolean not null default true,
  created_at         timestamptz not null default now()
);
create index proofs_owner_idx on public.proofs (owner_id);

-- Row level security: owners read their own rows; published proofs are public.
alter table public.simulations enable row level security;
alter table public.days        enable row level security;
alter table public.tasks       enable row level security;
alter table public.submissions enable row level security;
alter table public.messages    enable row level security;
alter table public.proofs      enable row level security;

create policy "simulations_select_own" on public.simulations for select to authenticated using ((select auth.uid()) = owner_id);
create policy "days_select_own"        on public.days        for select to authenticated using ((select auth.uid()) = owner_id);
create policy "tasks_select_own"       on public.tasks       for select to authenticated using ((select auth.uid()) = owner_id);
create policy "submissions_select_own" on public.submissions for select to authenticated using ((select auth.uid()) = owner_id);
create policy "messages_select_own"    on public.messages    for select to authenticated using ((select auth.uid()) = owner_id);
create policy "proofs_select_own"      on public.proofs      for select to authenticated using ((select auth.uid()) = owner_id);
create policy "proofs_select_published" on public.proofs     for select to anon, authenticated using (published);

grant select on public.simulations, public.days, public.tasks, public.submissions, public.messages to authenticated;
grant select on public.proofs to anon, authenticated;
