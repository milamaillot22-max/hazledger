-- Team invitations and several locations per account.
--
-- 1. clinic_invitations: an owner or admin invites a colleague by email as
--    an admin of the clinic. The invitation link carries a random token; it
--    is accepted only by a signed-in user whose account email is the invited
--    email, within 14 days, once.
-- 2. accept_clinic_invitation(): adds the membership (security definer,
--    there is no INSERT policy on clinic_members).
-- 3. remove_clinic_member(): owners and admins remove an admin; anyone but
--    the owner may leave. The owner is never removed.

create table public.clinic_invitations (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references public.clinics (id) on delete cascade,
  email       text not null check (email = lower(btrim(email)) and char_length(email) between 3 and 320 and email like '%_@_%'),
  role        text not null default 'admin' check (role in ('admin')),
  token       text not null unique check (token ~ '^[A-Za-z0-9_-]{32,64}$'),
  invited_by  uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default (now() + interval '14 days'),
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null
);

-- One open invitation per email and clinic.
create unique index clinic_invitations_open_email_idx
  on public.clinic_invitations (clinic_id, email) where accepted_at is null;
create index clinic_invitations_email_idx on public.clinic_invitations (email) where accepted_at is null;

alter table public.clinic_invitations enable row level security;

create policy "Owners and admins read their clinic's invitations"
  on public.clinic_invitations for select to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create policy "Owners and admins invite"
  on public.clinic_invitations for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and invited_by = (select auth.uid())
    and accepted_at is null
    and accepted_by is null
  );

create policy "Owners and admins cancel open invitations"
  on public.clinic_invitations for delete to authenticated
  using (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and accepted_at is null
  );

create function public.accept_clinic_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_email text;
  v_inv   public.clinic_invitations%rowtype;
begin
  if v_user is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  select lower(btrim(u.email)) into v_email from auth.users u where u.id = v_user;

  select * into v_inv from public.clinic_invitations i where i.token = p_token for update;
  if not found or v_inv.accepted_at is not null or v_inv.expires_at < now() then
    raise exception 'invitation_invalid' using errcode = 'P0001';
  end if;
  if v_email is distinct from v_inv.email then
    raise exception 'invitation_other_email' using errcode = 'P0001';
  end if;

  insert into public.clinic_members (clinic_id, user_id, role)
  values (v_inv.clinic_id, v_user, v_inv.role)
  on conflict (clinic_id, user_id) do nothing;

  update public.clinic_invitations
     set accepted_at = now(), accepted_by = v_user
   where id = v_inv.id;

  return v_inv.clinic_id;
end;
$$;

revoke all on function public.accept_clinic_invitation(text) from public, anon;
grant execute on function public.accept_clinic_invitation(text) to authenticated;

create function public.remove_clinic_member(p_clinic_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_role text;
begin
  if v_user is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  select m.role into v_role from public.clinic_members m where m.clinic_id = p_clinic_id and m.user_id = p_user_id;
  if v_role is null then
    return;
  end if;
  if v_role = 'owner' then
    raise exception 'owner_cannot_be_removed' using errcode = 'P0001';
  end if;
  if p_user_id <> v_user and not private.has_clinic_role(p_clinic_id, array['owner', 'admin']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.clinic_members m where m.clinic_id = p_clinic_id and m.user_id = p_user_id;
end;
$$;

revoke all on function public.remove_clinic_member(uuid, uuid) from public, anon;
grant execute on function public.remove_clinic_member(uuid, uuid) to authenticated;
