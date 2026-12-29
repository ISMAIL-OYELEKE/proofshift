-- The address a candidate signed up with, saved on their run of an employer's
-- job so that employer can contact the people they shortlist. It is read only
-- by the server for the job's owner and never appears on the public proof page.
alter table public.simulations add column candidate_email text;
