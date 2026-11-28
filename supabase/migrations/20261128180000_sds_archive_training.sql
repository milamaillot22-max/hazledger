-- ───────────────────────────────────────────────────────────────
-- 1. SDS archive (replaces deletion for confirmed SDSs)
--
-- 29 CFR 1910.1020(d)(1)(ii)(B) lets an employer keep, instead of every
-- SDS, a record of each chemical's identity, where it was used and when,
-- for 30 years. Confirmed SDSs are therefore archived, never deleted:
-- they leave the team QR view (which only shows status = 'current') but
-- stay readable by the practice. Deletion stays available only for scans
-- that were never confirmed (mistakes, failed scans).
--
-- Additive only: no column dropped, no row changed.
-- ───────────────────────────────────────────────────────────────

alter table public.sds_documents drop constraint sds_documents_status_check;
alter table public.sds_documents add constraint sds_documents_status_check
  check (status in ('processing', 'needs_review', 'current', 'failed', 'archived'));

alter table public.sds_documents
  add column archived_at    timestamptz,
  add column archived_by    uuid references auth.users (id),
  add column archive_reason text check (archive_reason in ('discontinued', 'replaced', 'other')),
  add column archive_note   text check (char_length(archive_note) <= 500),
  add column last_used_on   date;

alter table public.sds_documents add constraint sds_archive_consistent
  check ((status = 'archived') = (archived_at is not null));

comment on column public.sds_documents.archived_at is
  'When the product was retired from the library. Kept 30 years (29 CFR 1910.1020).';
comment on column public.sds_documents.last_used_on is
  'Last date the product was used at this location, as entered when archiving.';

-- Confirmed and archived SDSs can no longer be deleted, even through the API.
drop policy "Owners and admins delete SDS documents" on public.sds_documents;
create policy "Owners and admins delete unconfirmed scans"
  on public.sds_documents for delete to authenticated
  using (
    status in ('processing', 'needs_review', 'failed')
    and (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
  );

-- Their source files are protected the same way.
create index sds_documents_source_path_idx on public.sds_documents (source_path);

drop policy "Owners and admins delete SDS files" on storage.objects;
create policy "Owners and admins delete files of unconfirmed scans"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'sds-files'
    and (select private.has_clinic_role(private.clinic_id_from_path(name), array['owner', 'admin']))
    and not exists (
      select 1 from public.sds_documents d
      where d.source_path = storage.objects.name
        and d.status in ('current', 'archived')
    )
  );

-- ───────────────────────────────────────────────────────────────
-- 2. HazCom training records
--
-- 1910.1200(h)(1): train each employee on hazardous chemicals at initial
-- assignment and whenever a new chemical hazard is introduced. OSHA does
-- not prescribe a form; a dated record is what an inspector asks for.
-- Staff who leave are marked with left_on, never deleted while they have
-- training on record.
-- ───────────────────────────────────────────────────────────────

create table public.staff_members (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references public.clinics (id) on delete cascade,
  full_name   text not null check (char_length(btrim(full_name)) between 2 and 120),
  job_title   text check (char_length(job_title) <= 80),
  started_on  date,
  left_on     date,
  created_by  uuid not null default auth.uid() references auth.users (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint staff_dates_ordered check (left_on is null or started_on is null or left_on >= started_on),
  constraint staff_members_id_clinic_key unique (id, clinic_id)
);

create index staff_members_clinic_idx on public.staff_members (clinic_id, full_name);

create table public.training_records (
  id               uuid primary key default gen_random_uuid(),
  clinic_id        uuid not null references public.clinics (id) on delete cascade,
  staff_member_id  uuid not null,
  topic            text not null check (topic in ('initial', 'new_hazard', 'refresher')),
  trained_on       date not null,
  trainer          text check (char_length(trainer) <= 120),
  notes            text check (char_length(notes) <= 1000),
  created_by       uuid not null default auth.uid() references auth.users (id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- the record and the person always belong to the same clinic
  constraint training_staff_same_clinic foreign key (staff_member_id, clinic_id)
    references public.staff_members (id, clinic_id) on delete restrict
);

create index training_records_clinic_idx on public.training_records (clinic_id, trained_on desc);
create index training_records_staff_idx on public.training_records (staff_member_id, trained_on desc);

create trigger staff_members_set_updated_at
before update on public.staff_members
for each row execute function public.set_updated_at();

create trigger training_records_set_updated_at
before update on public.training_records
for each row execute function public.set_updated_at();

alter table public.staff_members enable row level security;
alter table public.training_records enable row level security;

create policy "Members read their clinic's staff"
  on public.staff_members for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));

create policy "Owners and admins add staff"
  on public.staff_members for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and created_by = (select auth.uid())
  );

create policy "Owners and admins update staff"
  on public.staff_members for update to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])))
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

-- Only possible while the person has no training on record (FK restrict).
create policy "Owners and admins remove staff added by mistake"
  on public.staff_members for delete to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create policy "Members read their clinic's training records"
  on public.training_records for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));

create policy "Owners and admins record training"
  on public.training_records for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and created_by = (select auth.uid())
  );

create policy "Owners and admins correct training records"
  on public.training_records for update to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])))
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create policy "Owners and admins delete training entered by mistake"
  on public.training_records for delete to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));
