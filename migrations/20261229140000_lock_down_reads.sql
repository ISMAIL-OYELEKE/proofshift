-- The app reads everything through server routes (service role), never from the
-- browser. Direct read access let a signed-in user fetch their own rows through
-- the data API, including the surprise follow-up question before opening it
-- and the hidden follow-up grade. Take that access away. The row level
-- security policies stay in place as a second lock.
revoke select on public.simulations, public.days, public.tasks, public.submissions, public.messages from authenticated;
revoke select on public.proofs from anon, authenticated;

-- One submission per attempt: two fast clicks on Submit can no longer both be
-- saved as separate attempts.
create unique index submissions_task_attempt_key on public.submissions (task_id, attempt);
