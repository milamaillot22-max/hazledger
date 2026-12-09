-- Micro-trainings in French for Canadian clinics (English + French; French
-- is required for staff training documents in Québec, Charter of the French
-- language, CQLR c C-11, s. 41). Existing rows hold 'en' or 'es' only.
alter table public.training_assignments
  drop constraint training_assignments_language_check,
  add constraint training_assignments_language_check check (language in ('en', 'es', 'fr'));
