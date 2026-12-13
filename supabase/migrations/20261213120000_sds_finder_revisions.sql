-- ───────────────────────────────────────────────────────────────
-- SDS finder and supplier revision watch
--
-- source_url: where an SDS found by name was downloaded from (https only).
-- revision_checked_at: last time the web was searched for a newer revision.
-- newer_version: a newer revision found online and not yet handled
--   ({url, revision_date, publisher, found_at}); cleared when the manager
--   imports or dismisses it. Written by the cron (service role) and cleared
--   by owners/admins through the existing update policy.
-- ───────────────────────────────────────────────────────────────

alter table public.sds_documents
  add column source_url text
    check (source_url is null or (source_url ~ '^https://' and char_length(source_url) <= 2000)),
  add column revision_checked_at timestamptz,
  add column newer_version jsonb
    check (newer_version is null or jsonb_typeof(newer_version) = 'object');

comment on column public.sds_documents.source_url is 'HTTPS address the SDS was downloaded from (SDS finder).';
comment on column public.sds_documents.revision_checked_at is 'Last web check for a newer revision of this SDS.';
comment on column public.sds_documents.newer_version is 'Newer revision found online, awaiting the manager: {url, revision_date, publisher, found_at}.';

-- Confirmed SDSs due for a revision check (never checked, or not in p_days), for live clinics.
create function public.sds_revisions_due(p_limit int, p_days int)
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
    and d.document_type = 'sds'
    and d.product_name is not null
    and d.revision_date is not null
    and (d.revision_checked_at is null
         or d.revision_checked_at < now() - make_interval(days => greatest(p_days, 1)))
    and private.clinic_qr_live(d.clinic_id)
  order by d.revision_checked_at nulls first, d.reviewed_at
  limit least(greatest(p_limit, 1), 50);
$$;

revoke all on function public.sds_revisions_due(int, int) from public, anon, authenticated;
grant execute on function public.sds_revisions_due(int, int) to service_role;
