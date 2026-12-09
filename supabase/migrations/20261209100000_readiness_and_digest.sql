-- ───────────────────────────────────────────────────────────────
-- Inspection readiness + weekly digest
--
-- 1. readiness_answers: the manager's answers to the checks only the clinic
--    can see (labels on bottles, a signed program). One row per rule; the
--    rule version is stored so an answer stops counting when a rule changes
--    (src/features/readiness/rules.ts).
-- 2. readiness_snapshots: the score once a week (written by the weekly job),
--    so the digest can show the trend.
-- 3. clinic_members.weekly_digest: opt-out of the Monday email.
-- 4. digest_sends: one row per clinic and week, so a retried job never
--    sends twice.
--
-- Strictly additive: new tables, one new column with a default. Nothing is
-- dropped, no existing row changes.
-- ───────────────────────────────────────────────────────────────

create table public.readiness_answers (
  clinic_id     uuid not null references public.clinics (id) on delete cascade,
  rule_id       text not null check (rule_id ~ '^[a-z0-9_]{2,60}$'),
  answer        text not null check (answer in ('yes', 'no', 'na')),
  rule_version  integer not null check (rule_version >= 1),
  answered_by   uuid not null default auth.uid() references auth.users (id),
  answered_at   timestamptz not null default now(),
  primary key (clinic_id, rule_id)
);

alter table public.readiness_answers enable row level security;

create policy "Members read their clinic's readiness answers"
  on public.readiness_answers for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));

create policy "Owners and admins answer readiness checks"
  on public.readiness_answers for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and answered_by = (select auth.uid())
  );

create policy "Owners and admins update readiness answers"
  on public.readiness_answers for update to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])))
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and answered_by = (select auth.uid())
  );

create table public.readiness_snapshots (
  clinic_id         uuid not null references public.clinics (id) on delete cascade,
  taken_on          date not null,
  met               integer not null check (met >= 0),
  applicable        integer not null check (applicable >= met),
  percent           integer not null check (percent between 0 and 100),
  rules_reviewed_on date not null,
  created_at        timestamptz not null default now(),
  primary key (clinic_id, taken_on)
);

alter table public.readiness_snapshots enable row level security;

-- Written only by the weekly job (service role); members read their history.
create policy "Members read their clinic's readiness history"
  on public.readiness_snapshots for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));

alter table public.clinic_members
  add column weekly_digest boolean not null default true;

comment on column public.clinic_members.weekly_digest is
  'Owners and admins receive the Monday digest unless they unsubscribed (signed link in the email).';

create table public.digest_sends (
  clinic_id        uuid not null references public.clinics (id) on delete cascade,
  week_of          date not null,
  recipient_count  integer not null check (recipient_count >= 0),
  sent_at          timestamptz not null default now(),
  primary key (clinic_id, week_of)
);

-- Service role only: no policy, so no member can read or write it.
alter table public.digest_sends enable row level security;
