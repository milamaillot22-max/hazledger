-- Invitation and membership rules, run against the real migrations
-- (tests/db/run.sh). Every expectation raises an exception when broken.
\set ON_ERROR_STOP 1

create or replace function pg_temp.as_user(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(p::text, ''), false);
$$;

-- Runs a statement that must fail with the given error text.
create or replace function pg_temp.expect_error(p_sql text, p_error text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'expected "%" from: %', p_error, p_sql;
exception when others then
  if sqlerrm not like '%' || p_error || '%' then
    raise exception 'expected "%", got "%" from: %', p_error, sqlerrm, p_sql;
  end if;
end $$;

grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'owner@clinic.com'),
  ('00000000-0000-0000-0000-00000000000b', 'Colleague@Clinic.com'),
  ('00000000-0000-0000-0000-00000000000c', 'intruder@evil.com');

set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select public.create_clinic('Smile Dental', 'NY', 'dental', 'US') as clinic \gset
insert into public.clinic_invitations (clinic_id, email, token, invited_by)
values (:'clinic', 'colleague@clinic.com', 'tokTOKtokTOKtokTOKtokTOKtokTOKtok1', '00000000-0000-0000-0000-00000000000a');

do $$ begin
  if (select count(*) from public.clinic_invitations) <> 1 then raise exception 'owner should see 1 invitation'; end if;
end $$;
select pg_temp.expect_error($$insert into public.clinic_invitations (clinic_id, email, token, invited_by)
  select id, 'colleague@clinic.com', 'tokTOKtokTOKtokTOKtokTOKtokTOKtok2', '00000000-0000-0000-0000-00000000000a' from public.clinics$$,
  'clinic_invitations_open_email_idx');

-- An outsider sees nothing, cannot accept someone else's invitation, cannot invite.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ begin
  if (select count(*) from public.clinic_invitations) <> 0 then raise exception 'outsider sees invitations'; end if;
  if (select count(*) from public.clinics) <> 0 then raise exception 'outsider sees the clinic'; end if;
end $$;
select pg_temp.expect_error($$select public.accept_clinic_invitation('tokTOKtokTOKtokTOKtokTOKtokTOKtok1')$$, 'invitation_other_email');
select pg_temp.expect_error(format($$insert into public.clinic_invitations (clinic_id, email, token, invited_by)
  values (%L, 'x@y.com', 'tokTOKtokTOKtokTOKtokTOKtokTOKtok3', '00000000-0000-0000-0000-00000000000c')$$, :'clinic'), 'row-level security');

-- The invited person (email in another case) accepts once and becomes an admin.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select public.accept_clinic_invitation('tokTOKtokTOKtokTOKtokTOKtokTOKtok1');
select pg_temp.expect_error($$select public.accept_clinic_invitation('tokTOKtokTOKtokTOKtokTOKtokTOKtok1')$$, 'invitation_invalid');
do $$ begin
  if (select role from public.clinic_members where user_id = '00000000-0000-0000-0000-00000000000b') <> 'admin' then raise exception 'colleague should be admin'; end if;
  if (select count(*) from public.clinics) <> 1 then raise exception 'colleague should see the clinic'; end if;
end $$;
select pg_temp.expect_error(format($$select public.remove_clinic_member(%L, '00000000-0000-0000-0000-00000000000a')$$, :'clinic'), 'owner_cannot_be_removed');

-- An outsider cannot remove anyone; the owner can remove the admin.
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect_error(format($$select public.remove_clinic_member(%L, '00000000-0000-0000-0000-00000000000b')$$, :'clinic'), 'forbidden');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select public.remove_clinic_member(:'clinic', '00000000-0000-0000-0000-00000000000b');
do $$ begin
  if (select count(*) from public.clinic_members) <> 1 then raise exception 'admin should be removed'; end if;
end $$;

-- Expired invitations are refused; anonymous callers cannot accept at all.
reset role;
insert into public.clinic_invitations (clinic_id, email, token, invited_by, expires_at)
values (:'clinic', 'intruder@evil.com', 'tokTOKtokTOKtokTOKtokTOKtokTOKtok9', '00000000-0000-0000-0000-00000000000a', now() - interval '1 minute');
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect_error($$select public.accept_clinic_invitation('tokTOKtokTOKtokTOKtokTOKtokTOKtok9')$$, 'invitation_invalid');
set role anon;
select pg_temp.as_user(null);
select pg_temp.expect_error($$select public.accept_clinic_invitation('tokTOKtokTOKtokTOKtokTOKtokTOKtok9')$$, 'permission denied');
reset role;
\echo 'invitations: all checks passed'
