-- ───────────────────────────────────────────────────────────────
-- Micro-trainings: a short training per product, in English and Spanish,
-- written from the product's confirmed SDS, approved once by the manager,
-- then completed by each employee on a phone (quiz + signature).
--
-- 1. training_modules: one per SDS, content for both languages.
-- 2. training_assignments: one per employee and module, opened through a
--    private link; completion writes a training_records row (new_hazard)
--    with the server's service role.
--
-- 29 CFR 1910.1200(h)(1), (h)(3); OSHA Training Standards Policy Statement
-- (April 28, 2010): training in a language and vocabulary employees
-- understand.
--
-- Strictly additive: new tables only.
-- ───────────────────────────────────────────────────────────────

create table public.training_modules (
  id               uuid primary key default gen_random_uuid(),
  clinic_id        uuid not null references public.clinics (id) on delete cascade,
  sds_id           uuid not null references public.sds_documents (id) on delete cascade,
  -- The SDS review this module was written from: a re-reviewed SDS makes it outdated.
  sds_reviewed_at  timestamptz not null,
  content          jsonb not null,
  practice_notes   text check (char_length(practice_notes) <= 1000),
  status           text not null default 'draft' check (status in ('draft', 'approved')),
  approved_by      uuid references auth.users (id),
  approved_at      timestamptz,
  model            text,
  created_by       uuid not null default auth.uid() references auth.users (id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint training_modules_one_per_sds unique (clinic_id, sds_id),
  constraint training_modules_approval_complete
    check ((status = 'approved') = (approved_at is not null and approved_by is not null)),
  constraint training_modules_id_clinic_key unique (id, clinic_id)
);

create trigger training_modules_set_updated_at
before update on public.training_modules
for each row execute function public.set_updated_at();

-- The SDS always belongs to the module's clinic.
create function private.training_module_sds_matches()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.sds_documents d where d.id = new.sds_id and d.clinic_id = new.clinic_id
  ) then
    raise exception 'training_modules.sds_id must belong to the same clinic';
  end if;
  return new;
end;
$$;

create trigger training_modules_sds_matches
before insert or update on public.training_modules
for each row execute function private.training_module_sds_matches();

alter table public.training_modules enable row level security;

create policy "Members read their clinic's training modules"
  on public.training_modules for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));

create policy "Owners and admins create training modules"
  on public.training_modules for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and created_by = (select auth.uid())
  );

create policy "Owners and admins update training modules"
  on public.training_modules for update to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])))
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create policy "Owners and admins delete training modules"
  on public.training_modules for delete to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create table public.training_assignments (
  id                  uuid primary key default gen_random_uuid(),
  clinic_id           uuid not null references public.clinics (id) on delete cascade,
  module_id           uuid not null,
  staff_member_id     uuid not null,
  token               text not null unique check (token ~ '^[A-Za-z0-9_-]{32,64}$'),
  created_by          uuid not null default auth.uid() references auth.users (id),
  created_at          timestamptz not null default now(),
  expires_at          timestamptz not null,
  completed_at        timestamptz,
  language            text check (language in ('en', 'es')),
  quiz_correct        integer check (quiz_correct >= 0),
  quiz_total          integer check (quiz_total > 0),
  signature           text check (char_length(btrim(signature)) between 2 and 120),
  training_record_id  uuid references public.training_records (id) on delete set null,
  constraint training_assignments_module_same_clinic foreign key (module_id, clinic_id)
    references public.training_modules (id, clinic_id) on delete cascade,
  constraint training_assignments_staff_same_clinic foreign key (staff_member_id, clinic_id)
    references public.staff_members (id, clinic_id) on delete cascade,
  constraint training_assignments_completion
    check ((completed_at is null) = (signature is null) and (completed_at is null) = (language is null))
);

create index training_assignments_clinic_idx on public.training_assignments (clinic_id, created_at desc);
create index training_assignments_module_idx on public.training_assignments (module_id);

alter table public.training_assignments enable row level security;

create policy "Members read their clinic's training assignments"
  on public.training_assignments for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));

create policy "Owners and admins assign trainings"
  on public.training_assignments for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and created_by = (select auth.uid())
    and completed_at is null
  );

create policy "Owners and admins withdraw open assignments"
  on public.training_assignments for delete to authenticated
  using (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and completed_at is null
  );
