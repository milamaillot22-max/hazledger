-- Open HazLedger to Manitoba, Nova Scotia, New Brunswick, Newfoundland and
-- Labrador, Prince Edward Island and Yukon (WHMIS rules in
-- src/features/readiness/whmis-rules-more.ts). Same list as CA_PROVINCES in
-- src/features/clinics/constants.ts. Widening only: every existing row stays valid.
alter table public.clinics drop constraint if exists clinics_ca_province_check;
alter table public.clinics add constraint clinics_ca_province_check
  check (country <> 'CA' or state in ('AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'ON', 'PE', 'QC', 'YT'));
