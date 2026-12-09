-- ───────────────────────────────────────────────────────────────
-- Staff page: the clinic's country
--
-- The team QR page shows the poison centre and the languages of the
-- clinic's country (Canada: provincial poison centre, English and French).
-- Same payload as before, plus clinic.country. Requires
-- 20261209230000_clinic_country.sql.
-- ───────────────────────────────────────────────────────────────

create or replace function public.get_public_safety_library(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'clinic', jsonb_build_object('name', c.name, 'state', c.state, 'country', c.country),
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
