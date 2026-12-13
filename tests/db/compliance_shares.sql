-- Shared compliance file links, run against the real migrations (tests/db/run.sh).
\set ON_ERROR_STOP 1

create or replace function pg_temp.as_user(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(p::text, ''), false);
$$;
create or replace function pg_temp.expect_error(p_sql text, p_error text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'expected "%" from: %', p_error, p_sql;
exception when others then
  if sqlerrm not like '%' || p_error || '%' then
    raise exception 'expected "%", got "%" from: %', p_error, sqlerrm, p_sql;
  end if;
end $$;
grant execute on all functions in schema pg_temp to anon, authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000005a1', 'owner@share.test'),
  ('00000000-0000-0000-0000-0000000005b2', 'outsider@share.test');

set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000005a1');
select public.create_clinic('Share Vet', 'TX', 'veterinary', 'US') as clinic \gset

-- The owner creates a link; a link longer than 31 days or already viewed is refused.
insert into public.compliance_shares (clinic_id, token, label, created_by, expires_at)
values (:'clinic', 'shareSHAREshareSHAREshareSHARE01', 'Insurer', '00000000-0000-0000-0000-0000000005a1', now() + interval '7 days')
returning id as share \gset
select pg_temp.expect_error(format($$insert into public.compliance_shares (clinic_id, token, label, created_by, expires_at)
  values (%L, 'shareSHAREshareSHAREshareSHARE02', 'Too long', '00000000-0000-0000-0000-0000000005a1', now() + interval '40 days')$$, :'clinic'),
  'check');
select pg_temp.expect_error(format($$insert into public.compliance_shares (clinic_id, token, label, created_by, expires_at, view_count)
  values (%L, 'shareSHAREshareSHAREshareSHARE03', 'Forged', '00000000-0000-0000-0000-0000000005a1', now() + interval '7 days', 5)$$, :'clinic'),
  'row-level security');
-- No direct update (only revoke).
update public.compliance_shares set expires_at = now() + interval '30 days';
do $$ begin
  if (select expires_at > now() + interval '8 days' from public.compliance_shares limit 1) then raise exception 'direct update must not apply'; end if;
end $$;

-- An outsider sees nothing and cannot revoke or open.
select pg_temp.as_user('00000000-0000-0000-0000-0000000005b2');
do $$ begin
  if (select count(*) from public.compliance_shares) <> 0 then raise exception 'outsider must not see links'; end if;
end $$;
select pg_temp.expect_error(format('select public.revoke_compliance_share(%L)', :'share'), 'not allowed');
select pg_temp.expect_error($$select * from public.open_compliance_share('shareSHAREshareSHAREshareSHARE01')$$, 'permission denied');
set role anon;
select pg_temp.as_user(null);
select pg_temp.expect_error($$select * from public.open_compliance_share('shareSHAREshareSHAREshareSHARE01')$$, 'permission denied');

-- Without a live plan the link does not open; with one, it opens and counts the view.
set role service_role;
do $$ begin
  if exists (select 1 from public.open_compliance_share('shareSHAREshareSHAREshareSHARE01')) then raise exception 'no plan: must not open'; end if;
end $$;
reset role;
insert into public.clinic_billing (clinic_id, plan, status) values (:'clinic', 'pro', 'active')
  on conflict (clinic_id) do update set status = 'active';
set role service_role;
do $$ begin
  if (select label from public.open_compliance_share('shareSHAREshareSHAREshareSHARE01')) is distinct from 'Insurer' then raise exception 'live plan: must open'; end if;
  if exists (select 1 from public.open_compliance_share('nopeNOPEnopeNOPEnopeNOPEnopeNOPE')) then raise exception 'unknown token must not open'; end if;
  if not exists (select 1 from public.open_compliance_share('shareSHAREshareSHAREshareSHARE01', false)) then raise exception 'p_count false must still open'; end if;
end $$;
reset role;
do $$ begin
  if (select view_count from public.compliance_shares limit 1) <> 1 then raise exception 'view must be counted'; end if;
end $$;

-- Revoked: closed for good.
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000005a1');
select public.revoke_compliance_share(:'share');
set role service_role;
do $$ begin
  if exists (select 1 from public.open_compliance_share('shareSHAREshareSHAREshareSHARE01')) then raise exception 'revoked link must not open'; end if;
end $$;
reset role;
\echo 'compliance shares: all checks passed'
