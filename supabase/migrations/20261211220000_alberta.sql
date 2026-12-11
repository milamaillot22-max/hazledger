-- Alberta clinics: HazLedger now covers the employer WHMIS rules of the
-- Alberta OHS Code, Part 29 (src/features/readiness/whmis-rules.ts).
alter table public.clinics drop constraint clinics_ca_province_check;

alter table public.clinics
  add constraint clinics_ca_province_check check (
    country <> 'CA'
    or state in ('AB', 'BC', 'ON', 'QC')
  );
