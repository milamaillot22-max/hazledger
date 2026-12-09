-- ───────────────────────────────────────────────────────────────
-- Zero data entry: supply orders
--
-- A clinic uploads (or forwards by email) an order confirmation or invoice.
-- The AI lists its line items and suggests which ones are chemical products;
-- the manager confirms each one. A confirmed chemical product needs an SDS
-- in the library (29 CFR 1910.1200(g)(1)) and belongs on the chemical list
-- ((e)(1)(i)); the readiness check and the Monday email follow up on it.
--
-- 1. supply_orders: one row per document received.
-- 2. supply_order_items: its line items, the AI suggestion and the
--    manager's decision.
-- 3. clinics.orders_inbox_token: the private part of the clinic's
--    forwarding address (orders+<token>@…).
--
-- Strictly additive: new tables and one new column. Nothing is dropped,
-- no existing value changes.
-- ───────────────────────────────────────────────────────────────

alter table public.clinics
  add column orders_inbox_token text not null
    default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);

alter table public.clinics
  add constraint clinics_orders_inbox_token_key unique (orders_inbox_token),
  add constraint clinics_orders_inbox_token_format check (orders_inbox_token ~ '^[a-z0-9]{12}$');

create table public.supply_orders (
  id                uuid primary key default gen_random_uuid(),
  clinic_id         uuid not null references public.clinics (id) on delete cascade,
  source            text not null check (source in ('upload', 'email')),
  status            text not null default 'processing' check (status in ('processing', 'ready', 'failed')),
  supplier          text,
  order_number      text,
  order_date        date,
  file_path         text,
  file_name         text,
  file_mime         text,
  email_from        text,
  email_subject     text,
  email_message_id  text,
  extraction        jsonb,
  extraction_model  text,
  error             text,
  created_by        uuid default auth.uid() references auth.users (id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint supply_orders_file_in_clinic_folder
    check (file_path is null or split_part(file_path, '/', 1) = clinic_id::text),
  constraint supply_orders_email_once unique (clinic_id, email_message_id)
);

create index supply_orders_clinic_created_idx on public.supply_orders (clinic_id, created_at desc);

create trigger supply_orders_set_updated_at
before update on public.supply_orders
for each row execute function public.set_updated_at();

alter table public.supply_orders enable row level security;

create policy "Members read their clinic's supply orders"
  on public.supply_orders for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));

-- Email imports are written by the server with the service role.
create policy "Owners and admins upload supply orders"
  on public.supply_orders for insert to authenticated
  with check (
    (select private.has_clinic_role(clinic_id, array['owner', 'admin']))
    and source = 'upload'
    and created_by = (select auth.uid())
  );

create policy "Owners and admins update supply orders"
  on public.supply_orders for update to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])))
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create policy "Owners and admins delete supply orders"
  on public.supply_orders for delete to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create table public.supply_order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.supply_orders (id) on delete cascade,
  clinic_id          uuid not null references public.clinics (id) on delete cascade,
  position           integer not null check (position >= 0),
  description        text not null check (char_length(description) between 1 and 500),
  product_name       text,
  manufacturer       text,
  supplier_sku       text,
  quantity           text,
  suggestion         text not null check (suggestion in ('chemical', 'not_chemical', 'unsure')),
  suggestion_reason  text,
  decision           text check (decision in ('needs_sds', 'not_hazardous')),
  decided_by         uuid references auth.users (id),
  decided_at         timestamptz,
  sds_id             uuid references public.sds_documents (id) on delete set null,
  created_at         timestamptz not null default now(),
  constraint supply_order_items_decision_complete
    check ((decision is null) = (decided_at is null))
);

create index supply_order_items_clinic_idx on public.supply_order_items (clinic_id, decision);
create index supply_order_items_order_idx on public.supply_order_items (order_id, position);
create index supply_order_items_sds_idx on public.supply_order_items (sds_id) where sds_id is not null;

-- An item always belongs to the same clinic as its order.
create function private.supply_item_clinic_matches()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.supply_orders o where o.id = new.order_id and o.clinic_id = new.clinic_id
  ) then
    raise exception 'supply_order_items.clinic_id must match its order';
  end if;
  if new.sds_id is not null and not exists (
    select 1 from public.sds_documents d where d.id = new.sds_id and d.clinic_id = new.clinic_id
  ) then
    raise exception 'supply_order_items.sds_id must belong to the same clinic';
  end if;
  return new;
end;
$$;

create trigger supply_order_items_clinic_matches
before insert or update on public.supply_order_items
for each row execute function private.supply_item_clinic_matches();

alter table public.supply_order_items enable row level security;

create policy "Members read their clinic's order items"
  on public.supply_order_items for select to authenticated
  using ((select private.is_clinic_member(clinic_id)));

create policy "Owners and admins add order items"
  on public.supply_order_items for insert to authenticated
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));

create policy "Owners and admins decide on order items"
  on public.supply_order_items for update to authenticated
  using ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])))
  with check ((select private.has_clinic_role(clinic_id, array['owner', 'admin'])));
