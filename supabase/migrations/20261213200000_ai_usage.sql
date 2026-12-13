-- ───────────────────────────────────────────────────────────────
-- AI usage: one row per Claude call (feature, model, tokens, estimated
-- cost), so spend is visible before the Anthropic credit runs out.
-- ai_budget_alerts remembers which budget alerts were already emailed.
-- Server-side only: RLS on, no policies (service role bypasses RLS).
-- ───────────────────────────────────────────────────────────────

create table public.ai_usage (
  id                 bigint generated always as identity primary key,
  created_at         timestamptz not null default now(),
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
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

create table public.ai_budget_alerts (
  key     text primary key check (char_length(key) between 1 and 40),
  sent_at timestamptz not null default now()
);
alter table public.ai_budget_alerts enable row level security;
revoke all on public.ai_budget_alerts from anon, authenticated;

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
