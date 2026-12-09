-- ───────────────────────────────────────────────────────────────
-- Bloodborne pathogens, 29 CFR 1910.1030
--
-- 1. bbp_programs: the clinic's Exposure Control Plan inputs: exposure
--    determination by job classification (c)(2), controls (d), vaccination
--    and post-exposure providers (f), annual review (c)(1)(iv).
-- 2. bbp_device_reviews: the annual, documented consideration of safer
--    medical devices (c)(1)(iv)(B), with the input of non-managerial
--    front-line employees (c)(1)(v).
-- 3. bbp_hbv_status: hepatitis B vaccination status per employee
--    (f)(2); part of the confidential medical record (h)(1)(ii)(B), so only
--    owners and admins can read it (h)(1)(iii).
-- 4. bbp_training_sessions / bbp_training_attendees: training records with
--    dates, content summary, trainer and qualifications, attendees and job
--    titles (h)(2)(i), kept 3 years (h)(2)(ii). Kept apart from HazCom
--    training records so neither standard's status is mixed with the other.
-- 5. bbp_sharps_injuries: the sharps injury log (h)(5): device type and
--    brand, work area, how it happened. No employee name: the log protects
--    the injured employee's confidentiality.
-- 6. staff_members.bbp_exposure: whether the person's job involves
--    occupational exposure (c)(2); null until determined.
--
-- Strictly additive.
-- ───────────────────────────────────────────────────────────────

alter table public.staff_members
  add column bbp_exposure boolean;

comment on column public.staff_members.bbp_exposure is
  'Occupational exposure to blood or OPIM in this job (29 CFR 1910.1030(c)(2)); null until determined.';

-- 1. Program ────────────────────────────────────────────────────
create table public.bbp_programs (
  clinic_id              uuid primary key references public.clinics (id) on delete cascade,
  -- Veterinary practices: the standard covers human blood and OPIM only.
  applies                boolean not null default true,
  -- [{ "title": "Dental hygienist", "exposure": "all"|"some", "tasks": ["..."] }]
  exposure_jobs          jsonb not null default '[]'::jsonb check (jsonb_typeof(exposure_jobs) = 'array'),
  engineering_controls   text check (char_length(engineering_controls) <= 2000),
  work_practices         text check (char_length(work_practices) <= 2000),
  ppe                    text check (char_length(ppe) <= 2000),
  housekeeping           text check (char_length(housekeeping) <= 2000),
  hbv_provider           text check (char_length(hbv_provider) <= 300),
  post_exposure_provider text check (char_length(post_exposure_provider) <= 300),
  plan_location          text check (char_length(plan_location) <= 300),
  reviewed_on            date,
  reviewed_by            uuid references auth.users (id),
  updated_by             uuid references auth.users (id),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create trigger bbp_programs_set_updated_at
before update on public.bbp_programs
for each row execute function public.set_updated_at();

-- 2. Safer device reviews ───────────────────────────────────────
create table public.bbp_device_reviews (
  id                  uuid primary key default gen_random_uuid(),
  clinic_id           uuid not null references public.clinics (id) on delete cascade,
  reviewed_on         date not null,
  devices_considered  text not null check (char_length(btrim(devices_considered)) between 3 and 2000),
  devices_selected    text check (char_length(devices_selected) <= 2000),
  employee_input      text not null check (char_length(btrim(employee_input)) between 3 and 2000),
  notes               text check (char_length(notes) <= 2000),
  created_by          uuid not null default auth.uid() references auth.users (id),
  created_at          timestamptz not null default now()
);

create index bbp_device_reviews_clinic_idx on public.bbp_device_reviews (clinic_id, reviewed_on desc);

-- 3. Hepatitis B vaccination status (confidential) ──────────────
create table public.bbp_hbv_status (
  staff_member_id  uuid primary key,
  clinic_id        uuid not null,
  status           text not null check (status in (
                     'offered', 'in_progress', 'complete', 'declined',
                     'previously_vaccinated', 'immune', 'contraindicated')),
  offered_on       date,
  -- Appendix A declination statement signed by the employee, (f)(2)(iv)
  declination_signed_on date,
  updated_by       uuid not null default auth.uid() references auth.users (id),
  updated_at       timestamptz not null default now(),
  constraint bbp_hbv_staff_same_clinic foreign key (staff_member_id, clinic_id)
    references public.staff_members (id, clinic_id) on delete cascade,
  constraint bbp_hbv_declined_signed check (status <> 'declined' or declination_signed_on is not null)
);

create index bbp_hbv_status_clinic_idx on public.bbp_hbv_status (clinic_id);

create trigger bbp_hbv_status_set_updated_at
before update on public.bbp_hbv_status
for each row execute function public.set_updated_at();

-- 4. Training records ───────────────────────────────────────────
create table public.bbp_training_sessions (
  id                      uuid primary key default gen_random_uuid(),
  clinic_id               uuid not null references public.clinics (id) on delete cascade,
  trained_on              date not null,
  kind                    text not null check (kind in ('initial', 'annual', 'update')),
  content_summary         text not null check (char_length(btrim(content_summary)) between 3 and 2000),
  trainer_name            text not null check (char_length(btrim(trainer_name)) between 2 and 120),
  trainer_qualifications  text not null check (char_length(btrim(trainer_qualifications)) between 2 and 500),
  created_by              uuid not null default auth.uid() references auth.users (id),
  created_at              timestamptz not null default now(),
  constraint bbp_training_sessions_id_clinic_key unique (id, clinic_id)
);

create index bbp_training_sessions_clinic_idx on public.bbp_training_sessions (clinic_id, trained_on desc);

create table public.bbp_training_attendees (
  session_id       uuid not null,
  staff_member_id  uuid not null,
  clinic_id        uuid not null,
  -- job title at the time of training, (h)(2)(i)(D)
  job_title        text check (char_length(job_title) <= 80),
  primary key (session_id, staff_member_id),
  constraint bbp_attendee_session_same_clinic foreign key (session_id, clinic_id)
    references public.bbp_training_sessions (id, clinic_id) on delete cascade,
  constraint bbp_attendee_staff_same_clinic foreign key (staff_member_id, clinic_id)
    references public.staff_members (id, clinic_id) on delete restrict
);

create index bbp_training_attendees_staff_idx on public.bbp_training_attendees (staff_member_id);

-- 5. Sharps injury log (no names) ───────────────────────────────
create table public.bbp_sharps_injuries (
  id            uuid primary key default gen_random_uuid(),
  clinic_id     uuid not null references public.clinics (id) on delete cascade,
  occurred_on   date not null,
  device_type   text not null check (char_length(btrim(device_type)) between 2 and 200),
  device_brand  text check (char_length(device_brand) <= 200),
  work_area     text not null check (char_length(btrim(work_area)) between 2 and 200),
  description   text not null check (char_length(btrim(description)) between 3 and 2000),
  created_by    uuid not null default auth.uid() references auth.users (id),
  created_at    timestamptz not null default now()
);

create index bbp_sharps_injuries_clinic_idx on public.bbp_sharps_injuries (clinic_id, occurred_on desc);

-- RLS ───────────────────────────────────────────────────────────
alter table public.bbp_programs enable row level security;
alter table public.bbp_device_reviews enable row level security;
alter table public.bbp_hbv_status enable row level security;
alter table public.bbp_training_sessions enable row level security;
alter table public.bbp_training_attendees enable row level security;
alter table public.bbp_sharps_injuries enable row level security;

-- The plan is available to employees (c)(1)(iii): every member reads it.
create policy "Members read their clinic's BBP program"
  on public.bbp_programs for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));
create policy "Owners and admins create the BBP program"
  on public.bbp_programs for insert to authenticated
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));
create policy "Owners and admins update the BBP program"
  on public.bbp_programs for update to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])))
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create policy "Members read safer device reviews"
  on public.bbp_device_reviews for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));
create policy "Owners and admins record safer device reviews"
  on public.bbp_device_reviews for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and created_by = (select auth.uid())
  );

-- Medical record: owners and admins only, for every operation.
create policy "Owners and admins read HBV status"
  on public.bbp_hbv_status for select to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));
create policy "Owners and admins record HBV status"
  on public.bbp_hbv_status for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and updated_by = (select auth.uid())
  );
create policy "Owners and admins update HBV status"
  on public.bbp_hbv_status for update to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])))
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and updated_by = (select auth.uid())
  );

create policy "Members read BBP training sessions"
  on public.bbp_training_sessions for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));
create policy "Owners and admins record BBP training sessions"
  on public.bbp_training_sessions for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and created_by = (select auth.uid())
  );

create policy "Members read BBP training attendees"
  on public.bbp_training_attendees for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));
create policy "Owners and admins record BBP training attendees"
  on public.bbp_training_attendees for insert to authenticated
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

-- Confidential log: owners and admins only. No update or delete: kept for the period of 1904.33 (5 years), (h)(5)(iii).
create policy "Owners and admins read the sharps injury log"
  on public.bbp_sharps_injuries for select to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));
create policy "Owners and admins add to the sharps injury log"
  on public.bbp_sharps_injuries for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and created_by = (select auth.uid())
  );
