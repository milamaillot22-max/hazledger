-- ───────────────────────────────────────────────────────────────
-- Shared compliance file: a read-only link an owner or admin sends to an
-- inspector, an insurer or the group's head office. It shows the inspection
-- check, the SDS index (with the PDFs) and a training summary, never staff
-- names. Each link expires (31 days at most), can be revoked at any time,
-- counts its views, and works only while the clinic's plan is live.
-- Anonymous visitors never touch the table: the page reads it server-side
-- through open_compliance_share() (service role only).
-- ───────────────────────────────────────────────────────────────

create table public.compliance_shares (
  id             uuid primary key default gen_random_uuid(),
  clinic_id      uuid not null references public.clinics (id) on delete cascade,
  token          text not null unique check (token ~ '^[A-Za-z0-9_-]{32,64}$'),
  label          text not null check (char_length(btrim(label)) between 1 and 80),
  created_by     uuid not null references auth.users (id) on delete cascade,
  created_at     timestamptz not null default now(),
  expires_at     timestamptz not null,
  revoked_at     timestamptz,
  view_count     integer not null default 0 check (view_count >= 0),
  last_viewed_at timestamptz,
  check (expires_at > created_at and expires_at <= created_at + interval '31 days')
);

create index compliance_shares_clinic_idx on public.compliance_shares (clinic_id, created_at desc);

alter table public.compliance_shares enable row level security;

create policy "Owners and admins read their clinic's shared links"
  on public.compliance_shares for select to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create policy "Owners and admins create shared links"
  on public.compliance_shares for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and created_by = (select auth.uid())
    and revoked_at is null
    and view_count = 0
    and last_viewed_at is null
  );

-- Revoking is the only change allowed, and it cannot be undone.
create function public.revoke_compliance_share(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clinic uuid;
begin
  select clinic_id into v_clinic from public.compliance_shares where id = p_id;
  if v_clinic is null or not private.has_clinic_role(v_clinic, array['owner', 'admin']) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.compliance_shares set revoked_at = coalesce(revoked_at, now()) where id = p_id;
end;
$$;

revoke all on function public.revoke_compliance_share(uuid) from public, anon;
grant execute on function public.revoke_compliance_share(uuid) to authenticated;

-- Opens a link: the clinic and label when the token is valid, not expired,
-- not revoked and the clinic's plan is live; counts the view unless p_count
-- is false (opening one SDS from the page is not a new visit). Empty otherwise.
create function public.open_compliance_share(p_token text, p_count boolean default true)
returns table (clinic_id uuid, label text, expires_at timestamptz)
language sql
volatile
security definer
set search_path = ''
as $$
  update public.compliance_shares s
     set view_count = s.view_count + case when p_count then 1 else 0 end,
         last_viewed_at = case when p_count then now() else s.last_viewed_at end
   where s.token = p_token
     and s.revoked_at is null
     and s.expires_at > now()
     and private.clinic_qr_live(s.clinic_id)
  returning s.clinic_id, s.label, s.expires_at;
$$;

revoke all on function public.open_compliance_share(text, boolean) from public, anon, authenticated;
grant execute on function public.open_compliance_share(text, boolean) to service_role;
