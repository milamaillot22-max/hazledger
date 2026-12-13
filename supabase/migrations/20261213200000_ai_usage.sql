-- ───────────────────────────────────────────────────────────────
-- AI usage: one row per Claude call (clinic when the call was made for one,
-- feature, model, tokens, estimated
-- cost), so spend is visible before the Anthropic credit runs out.
-- admin_alerts remembers which owner alerts were already emailed (budget
-- steps, new customers, daily report), so each goes out once.
-- Server-side only: RLS on, no policies (service role bypasses RLS).
-- ───────────────────────────────────────────────────────────────

create table public.ai_usage (
  id                 bigint generated always as identity primary key,
  created_at         timestamptz not null default now(),
  clinic_id          uuid references public.clinics (id) on delete set null,
  feature            text not null check (char_length(feature) between 1 and 40),
  model              text not null check (char_length(model) between 1 and 80),
  input_tokens       integer not null default 0 check (input_tokens >= 0),
  output_tokens      integer not null default 0 check (output_tokens >= 0),
  cache_read_tokens  integer not null default 0 check (cache_read_tokens >= 0),
  cache_write_tokens integer not null default 0 check (cache_write_tokens >= 0),
  web_searches       integer not null default 0 check (web_searches >= 0),
  cost_usd           numeric(10, 4) not null default 0 check (cost_usd >= 0)
);

create index ai_usage_created_idx on public.ai_usage (created_at);
create index ai_usage_clinic_idx on public.ai_usage (clinic_id, created_at) where clinic_id is not null;
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

create table public.admin_alerts (
  key     text primary key check (char_length(key) between 1 and 80),
  sent_at timestamptz not null default now()
);
alter table public.admin_alerts enable row level security;
revoke all on public.admin_alerts from anon, authenticated;

-- What the owner's report reads: sign-ups, clinics and subscriptions.
create function public.owner_activity()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'signups_24h', (select count(*) from auth.users u where u.created_at > now() - interval '24 hours'),
    'users_total', (select count(*) from auth.users),
    'clinics_24h', (select count(*) from public.clinics c where c.created_at > now() - interval '24 hours'),
    'clinics_total', (select count(*) from public.clinics),
    'subscriptions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'clinic_id', b.clinic_id, 'clinic', c.name, 'country', c.country, 'state', c.state,
        'practice_type', c.practice_type, 'status', b.status, 'plan', b.plan, 'cycle', b.billing_cycle
      ) order by b.created_at desc)
      from public.clinic_billing b join public.clinics c on c.id = b.clinic_id
      where b.status in ('trialing', 'active', 'past_due', 'unpaid')
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.owner_activity() from public, anon, authenticated;
grant execute on function public.owner_activity() to service_role;

-- Spend this calendar month (UTC) and in the last 24 hours, by feature.
create function public.ai_spend_summary()
returns table (feature text, month_usd numeric, day_usd numeric, calls_month bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select u.feature,
         sum(u.cost_usd) as month_usd,
         coalesce(sum(u.cost_usd) filter (where u.created_at > now() - interval '24 hours'), 0) as day_usd,
         count(*) as calls_month
  from public.ai_usage u
  where u.created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'
     or u.created_at > now() - interval '24 hours'
  group by u.feature
  order by month_usd desc;
$$;

revoke all on function public.ai_spend_summary() from public, anon, authenticated;
grant execute on function public.ai_spend_summary() to service_role;
