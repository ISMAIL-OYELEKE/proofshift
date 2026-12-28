-- Honest work signals instead of proctoring.
-- signals: what the browser saw while the answer was written
--   { activeSeconds, typedChars, pastedChars }.
-- follow-up: after each review the manager asks one surprise question about the
-- candidate's own answer (stored in review.followUpQuestion). The timer starts on
-- the server when they open it, so the time taken can't be faked from the browser.
alter table public.submissions
  add column signals              jsonb,
  add column followup_started_at  timestamptz,
  add column followup_answer      text,
  add column followup_seconds     int;
