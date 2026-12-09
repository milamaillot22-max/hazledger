-- ───────────────────────────────────────────────────────────────
-- General WHMIS course (Canadian clinics): one per clinic, stored in
-- training_modules next to the per-product micro-trainings so that it is
-- approved, assigned and completed the same way (private link, quiz,
-- signature). Its text lives in the application, versioned
-- (course_version); the row holds the clinic's own procedures
-- (practice_notes) and the manager's approval.
--
-- Ontario: Reg. 860, s. 7(1); British Columbia: OHS Regulation, s. 5.6,
-- 5.7; Québec: CQLR c S-2.1, r 8.1, s. 30 to 32.
--
-- Additive: existing rows become kind = 'product' and keep their SDS.
-- ───────────────────────────────────────────────────────────────

alter table public.training_modules
  add column kind text not null default 'product' check (kind in ('product', 'whmis_general')),
  add column course_version integer check (course_version > 0),
  alter column sds_id drop not null,
  alter column sds_reviewed_at drop not null;

alter table public.training_modules
  add constraint training_modules_kind_shape check (
    (kind = 'product' and sds_id is not null and sds_reviewed_at is not null and course_version is null)
    or (kind = 'whmis_general' and sds_id is null and sds_reviewed_at is null and course_version is not null)
  );

create unique index training_modules_one_general_course
  on public.training_modules (clinic_id) where kind = 'whmis_general';

-- The SDS, when there is one, belongs to the module's clinic; the WHMIS
-- course belongs to a Canadian clinic.
create or replace function private.training_module_sds_matches()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.sds_id is not null and not exists (
    select 1 from public.sds_documents d where d.id = new.sds_id and d.clinic_id = new.clinic_id
  ) then
    raise exception 'training_modules.sds_id must belong to the same clinic';
  end if;
  if new.kind = 'whmis_general' and not exists (
    select 1 from public.clinics c where c.id = new.clinic_id and c.country = 'CA'
  ) then
    raise exception 'the WHMIS course is for Canadian clinics';
  end if;
  return new;
end;
$$;
