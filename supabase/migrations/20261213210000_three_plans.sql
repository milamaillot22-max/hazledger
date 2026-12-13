-- ───────────────────────────────────────────────────────────────
-- Three plans: Essential, Clinic (id 'pro', unchanged for existing
-- customers) and Group (up to 3 locations on one subscription).
--
-- A location covered by another location's Group subscription gets its own
-- clinic_billing row with covered_by set; the Stripe webhook mirrors the
-- paying location's status onto it, so private.clinic_qr_live and every
-- other check work unchanged.
-- ───────────────────────────────────────────────────────────────

alter table public.clinic_billing drop constraint if exists clinic_billing_plan_check;
alter table public.clinic_billing
  add constraint clinic_billing_plan_check check (plan in ('starter', 'essential', 'pro', 'group'));

alter table public.clinic_billing
  add column covered_by uuid references public.clinics (id) on delete set null;

create index clinic_billing_covered_by_idx on public.clinic_billing (covered_by) where covered_by is not null;

comment on column public.clinic_billing.covered_by is 'Location whose Group subscription covers this one (null when the location pays for itself).';

-- Supplier revision checks cost AI calls: Clinic and Group plans only.
create or replace function public.sds_revisions_due(p_limit int, p_days int)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.id
  from public.sds_documents d
  join public.clinic_billing b on b.clinic_id = d.clinic_id
  where d.status = 'current'
    and d.archived_at is null
    and d.document_type = 'sds'
    and d.product_name is not null
    and d.revision_date is not null
    and (d.revision_checked_at is null
         or d.revision_checked_at < now() - make_interval(days => greatest(p_days, 1)))
    and b.plan in ('pro', 'group')
    and private.clinic_qr_live(d.clinic_id)
  order by d.revision_checked_at nulls first, d.reviewed_at
  limit least(greatest(p_limit, 1), 50);
$$;

revoke all on function public.sds_revisions_due(int, int) from public, anon, authenticated;
grant execute on function public.sds_revisions_due(int, int) to service_role;
