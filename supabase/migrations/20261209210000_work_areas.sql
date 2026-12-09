-- ───────────────────────────────────────────────────────────────
-- Room map: work areas and the products used in each
--
-- SDSs are readily accessible to employees "in their work area(s)"
-- (29 CFR 1910.1200(g)(8)); the chemical list may be compiled for the
-- workplace as a whole or for individual work areas ((e)(1)(i)); training
-- covers the hazardous chemicals in the employee's work area ((h)(1)).
--
-- 1. work_areas: the practice's rooms (operatory 1, sterilization, lab...).
-- 2. sds_work_areas: which products are used or stored in which room.
-- 3. get_public_safety_library returns the rooms and each product's rooms,
--    so a poster can open on its room (/c/<token>?area=<id>).
--
-- Strictly additive.
-- ───────────────────────────────────────────────────────────────

alter table public.sds_documents
  add constraint sds_documents_id_clinic_key unique (id, clinic_id);

create table public.work_areas (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references public.clinics (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 2 and 60),
  created_by  uuid not null default auth.uid() references auth.users (id),
  created_at  timestamptz not null default now(),
  constraint work_areas_id_clinic_key unique (id, clinic_id)
);

create unique index work_areas_clinic_name_idx on public.work_areas (clinic_id, lower(btrim(name)));

create table public.sds_work_areas (
  sds_id     uuid not null,
  area_id    uuid not null,
  clinic_id  uuid not null,
  primary key (sds_id, area_id),
  constraint sds_work_areas_sds_same_clinic foreign key (sds_id, clinic_id)
    references public.sds_documents (id, clinic_id) on delete cascade,
  constraint sds_work_areas_area_same_clinic foreign key (area_id, clinic_id)
    references public.work_areas (id, clinic_id) on delete cascade
);

create index sds_work_areas_area_idx on public.sds_work_areas (area_id);
create index sds_work_areas_clinic_idx on public.sds_work_areas (clinic_id);

alter table public.work_areas enable row level security;
alter table public.sds_work_areas enable row level security;

create policy "Members read their clinic's work areas"
  on public.work_areas for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));
create policy "Owners and admins add work areas"
  on public.work_areas for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and created_by = (select auth.uid())
  );
create policy "Owners and admins rename work areas"
  on public.work_areas for update to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])))
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));
create policy "Owners and admins remove work areas"
  on public.work_areas for delete to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create policy "Members read where products are used"
  on public.sds_work_areas for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));
create policy "Owners and admins place products in rooms"
  on public.sds_work_areas for insert to authenticated
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));
create policy "Owners and admins remove products from rooms"
  on public.sds_work_areas for delete to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

-- Same payload as before, plus the rooms and each product's rooms.
create or replace function public.get_public_safety_library(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'clinic', jsonb_build_object('name', c.name, 'state', c.state),
    'suspended', not private.clinic_qr_live(c.id),
    'areas', case when not private.clinic_qr_live(c.id) then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name) order by lower(a.name))
      from public.work_areas a
      where a.clinic_id = c.id
    ), '[]'::jsonb) end,
    'documents', case when not private.clinic_qr_live(c.id) then '[]'::jsonb else coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', d.id,
          'product_name', d.product_name,
          'manufacturer', d.manufacturer,
          'emergency_phone', d.emergency_phone,
          'revision_date', d.revision_date,
          'signal_word', d.signal_word,
          'pictograms', d.pictograms,
          'hazard_statements', d.hazard_statements,
          'ppe', d.ppe,
          'document_type', d.document_type,
          'sections', coalesce((
            select jsonb_agg(s order by (s->>'number')::int)
            from jsonb_array_elements(d.sections) s
            where (s->>'number')::int in (4, 5, 6, 7, 8)
          ), '[]'::jsonb),
          'emergency_guide', d.emergency_guide,
          'area_ids', coalesce((
            select jsonb_agg(w.area_id) from public.sds_work_areas w where w.sds_id = d.id
          ), '[]'::jsonb)
        )
        order by lower(coalesce(d.product_name, ''))
      )
      from public.sds_documents d
      where d.clinic_id = c.id and d.status = 'current' and d.archived_at is null
    ), '[]'::jsonb) end
  )
  from public.clinics c
  where c.public_access_token = p_token
    and c.public_access_enabled
    and length(p_token) = 32;
$$;
