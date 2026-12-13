-- AI usage is server-side only (tests/db/run.sh).
\set ON_ERROR_STOP 1
insert into public.ai_usage (feature, model, input_tokens, output_tokens, cost_usd) values
  ('scanner', 'claude-opus-5-5', 30000, 8000, 0.28),
  ('scanner', 'claude-opus-5-5', 30000, 8000, 0.28),
  ('emergency', 'claude-opus-5-5', 5000, 3000, 0.08);
set role service_role;
do $$ begin
  if (select month_usd from public.ai_spend_summary() where feature = 'scanner') <> 0.56 then raise exception 'scanner month spend should be 0.56'; end if;
  if (select calls_month from public.ai_spend_summary() where feature = 'emergency') <> 1 then raise exception 'one emergency call'; end if;
end $$;
do $$ begin
  if (public.owner_activity() ->> 'users_total')::int < 0 then raise exception 'owner_activity should count users'; end if;
  if jsonb_typeof(public.owner_activity() -> 'subscriptions') <> 'array' then raise exception 'subscriptions should be an array'; end if;
end $$;
set role authenticated;
do $$ begin
  begin
    perform count(*) from public.ai_usage;
    raise exception 'authenticated must not read ai_usage';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.ai_spend_summary();
    raise exception 'authenticated must not call ai_spend_summary';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.owner_activity();
    raise exception 'authenticated must not call owner_activity';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
\echo 'ai usage: all checks passed'
