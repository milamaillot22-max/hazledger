-- ───────────────────────────────────────────────────────────────
-- Emergency guides: stop retrying a failed SDS every hour.
--
-- Until now an SDS whose guide failed (declined, or rejected by our checks)
-- stayed "pending" and the hourly job paid for a new attempt every hour,
-- forever. Now a failure is counted: the next attempt waits 24 hours, and
-- after 3 failures the SDS is left alone (the staff page still shows the
-- SDS sections; a manager can still open the product). Outages on our side
-- (API down, no credits) are not counted.
-- ───────────────────────────────────────────────────────────────

alter table public.sds_documents
  add column emergency_guide_failures smallint not null default 0 check (emergency_guide_failures >= 0),
  add column emergency_guide_failed_at timestamptz;

create or replace function public.emergency_guides_pending(p_limit int)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.id
  from public.sds_documents d
  where d.status = 'current'
    and d.archived_at is null
    and d.emergency_guide is null
    and coalesce(d.document_type, 'sds') <> 'other'
    and d.emergency_guide_failures < 3
    and (d.emergency_guide_failed_at is null or d.emergency_guide_failed_at < now() - interval '24 hours')
    and private.clinic_qr_live(d.clinic_id)
  order by d.emergency_guide_failures, d.reviewed_at desc nulls last
  limit least(greatest(p_limit, 1), 50);
$$;

revoke all on function public.emergency_guides_pending(int) from public, anon, authenticated;
grant execute on function public.emergency_guides_pending(int) to service_role;
