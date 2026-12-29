-- The follow-up answer is graded: does it show the candidate understands their
-- own work? pass, weak (an honest "I don't know" or a vague answer) or fail
-- (no real answer). A failed follow-up caps that task's score on the proof page.
-- The grade is not shown to the candidate during the week.
alter table public.submissions
  add column followup_grade text check (followup_grade in ('pass', 'weak', 'fail')),
  add column followup_note  text;
