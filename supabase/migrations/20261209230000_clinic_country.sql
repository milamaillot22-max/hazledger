-- ───────────────────────────────────────────────────────────────
-- Clinic country: United States (OSHA HazCom) or Canada (WHMIS)
--
-- In Canada the employer's WHMIS duties are set by each province
-- (Ontario: OHSA + R.R.O. 1990, Reg. 860; British Columbia: OHS
-- Regulation Part 5; Québec: CQLR c S-2.1, r 8.1), so `state` keeps the
-- two-letter province code and `country` selects the rule set.
--
-- 1. clinics.country: 'US' (default, every existing clinic) or 'CA'.
-- 2. A Canadian clinic's `state` must be a province with a verified rule
--    set (ON, BC, QC). Alberta and others are added with their rules.
-- 3. create_clinic takes the country (defaults to 'US').
--
-- Strictly additive for existing clinics.
-- ───────────────────────────────────────────────────────────────

alter table public.clinics
  add column country text not null default 'US'
    constraint clinics_country_check check (country in ('US', 'CA'));

alter table public.clinics
  add constraint clinics_ca_province_check check (
    country <> 'CA'
    or state in ('BC', 'ON', 'QC')
  );

comment on column public.clinics.country is
  'US (OSHA HazCom) or CA (WHMIS, provincial rules). state holds the USPS state or Canadian province code.';

drop function public.create_clinic(text, text, text);

create function public.create_clinic(
  p_name text,
  p_state text,
  p_practice_type text,
  p_country text default 'US'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id   uuid := auth.uid();
  v_clinic_id uuid;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  insert into public.clinics (name, state, practice_type, country, created_by)
  values (btrim(p_name), upper(btrim(p_state)), p_practice_type, upper(btrim(p_country)), v_user_id)
  returning id into v_clinic_id;

  insert into public.clinic_members (clinic_id, user_id, role)
  values (v_clinic_id, v_user_id, 'owner');

  return v_clinic_id;
end;
$$;

revoke all on function public.create_clinic(text, text, text, text) from public, anon;
grant execute on function public.create_clinic(text, text, text, text) to authenticated;
