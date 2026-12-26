-- Origin Technologies: Phase 1 Multi-Tenant Engine (Farms & Restaurants)
-- Tenant #1: Meadowlay Farm (Limuru, Kiambu)
-- Additive migration: preserves public.orders and all existing template tables.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Tenants
create table if not exists public.tenants (
  id                    uuid primary key default gen_random_uuid(),
  slug                  text not null unique,
  name                  text not null,
  vertical_type         text not null check (vertical_type in ('farm', 'restaurant')),
  currency              text not null default 'KES',
  timezone              text not null default 'Africa/Nairobi',
  whatsapp_number       text,
  mpesa_shortcode       text,
  mpesa_shortcode_type  text check (mpesa_shortcode_type in ('till', 'paybill')),
  owner_alert_email     text,
  daily_digest_hour     integer not null default 19 check (daily_digest_hour between 0 and 23),
  is_active             boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

drop trigger if exists tenants_set_updated_at on public.tenants;
create trigger tenants_set_updated_at
  before update on public.tenants
  for each row execute function public.set_updated_at();

-- 2. Tenant Members (maps auth.users -> tenant roles)
create table if not exists public.tenant_members (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references public.tenants(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  role          text not null check (role in ('owner', 'manager', 'staff')),
  display_name  text,
  created_at    timestamptz not null default now(),
  unique (tenant_id, user_id)
);

create index if not exists idx_tenant_members_user_tenant on public.tenant_members (user_id, tenant_id);

-- 3. Catalog Items (Farm harvest / spring water & Restaurant daily menu)
create table if not exists public.catalog_items (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references public.tenants(id) on delete cascade,
  sku           text not null,
  name          text not null,
  category      text not null,
  unit          text not null,
  price_kes     integer not null check (price_kes >= 0),
  stock_qty     integer check (stock_qty is null or stock_qty >= 0),
  is_available  boolean not null default true,
  is_featured   boolean not null default false,
  sort_order    integer not null default 0,
  notes         text,
  updated_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (tenant_id, sku)
);

create index if not exists idx_catalog_items_tenant_avail_sort on public.catalog_items (tenant_id, is_available, sort_order);
create index if not exists idx_catalog_items_updated_by on public.catalog_items (updated_by);

drop trigger if exists catalog_items_set_updated_at on public.catalog_items;
create trigger catalog_items_set_updated_at
  before update on public.catalog_items
  for each row execute function public.set_updated_at();

-- 4. Delivery Zones
create table if not exists public.delivery_zones (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references public.tenants(id) on delete cascade,
  name              text not null,
  delivery_fee_kes  integer not null default 0 check (delivery_fee_kes >= 0),
  min_order_kes     integer not null default 0 check (min_order_kes >= 0),
  eta_label         text not null,
  is_active         boolean not null default true,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (tenant_id, name)
);

create index if not exists idx_delivery_zones_tenant_active_sort on public.delivery_zones (tenant_id, is_active, sort_order);

drop trigger if exists delivery_zones_set_updated_at on public.delivery_zones;
create trigger delivery_zones_set_updated_at
  before update on public.delivery_zones
  for each row execute function public.set_updated_at();

-- 5. Tenant Orders
create table if not exists public.tenant_orders (
  id                    uuid primary key default gen_random_uuid(),
  tenant_id             uuid not null references public.tenants(id) on delete cascade,
  order_code            text not null,
  channel               text not null default 'web' check (channel in ('web', 'whatsapp', 'phone', 'walkin')),
  customer_name         text not null,
  customer_phone        text not null,
  delivery_zone_id      uuid references public.delivery_zones(id) on delete set null,
  delivery_address      text,
  items                 jsonb not null default '[]'::jsonb,
  subtotal_kes          integer not null default 0 check (subtotal_kes >= 0),
  delivery_fee_kes      integer not null default 0 check (delivery_fee_kes >= 0),
  total_kes             integer not null default 0 check (total_kes >= 0),
  payment_status        text not null default 'unpaid' check (payment_status in ('unpaid', 'stk_sent', 'paid_verified', 'failed', 'voided')),
  payment_verified_by   text check (payment_verified_by in ('daraja_callback', 'c2b_callback', 'manual_override')),
  mpesa_receipt_number  text,
  checkout_request_id   text,
  order_status          text not null default 'new' check (order_status in ('new', 'confirmed', 'packing', 'dispatched', 'delivered', 'cancelled')),
  notes                 text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (tenant_id, order_code)
);

create index if not exists idx_tenant_orders_tenant_created on public.tenant_orders (tenant_id, created_at desc);
create index if not exists idx_tenant_orders_tenant_status on public.tenant_orders (tenant_id, order_status);
create index if not exists idx_tenant_orders_delivery_zone on public.tenant_orders (delivery_zone_id);
create index if not exists idx_tenant_orders_checkout_req on public.tenant_orders (checkout_request_id) where checkout_request_id is not null;

drop trigger if exists tenant_orders_set_updated_at on public.tenant_orders;
create trigger tenant_orders_set_updated_at
  before update on public.tenant_orders
  for each row execute function public.set_updated_at();

-- 6. Payment Events (PayGuard v1 immutable audit log)
create table if not exists public.payment_events (
  id                    uuid primary key default gen_random_uuid(),
  tenant_id             uuid not null references public.tenants(id) on delete cascade,
  order_id              uuid references public.tenant_orders(id) on delete set null,
  provider              text not null default 'mpesa_daraja',
  event_type            text not null,
  mpesa_receipt_number  text,
  checkout_request_id   text,
  amount_kes            integer,
  payer_phone           text,
  shortcode             text,
  result_code           text,
  result_desc           text,
  raw_payload           jsonb not null default '{}'::jsonb,
  created_at            timestamptz not null default now()
);

create index if not exists idx_payment_events_tenant_created on public.payment_events (tenant_id, created_at desc);
create index if not exists idx_payment_events_order_id on public.payment_events (order_id);
create index if not exists idx_payment_events_checkout_req on public.payment_events (checkout_request_id) where checkout_request_id is not null;

-- Enable RLS on all new tables
alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;
alter table public.catalog_items enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.tenant_orders enable row level security;
alter table public.payment_events enable row level security;

-- Restrict anon column access on tenants so owner_alert_email and shortcode settings stay private
revoke select on public.tenants from anon;
grant select (id, slug, name, vertical_type, currency, timezone, whatsapp_number, is_active) on public.tenants to anon;

-- Explicit grants for authenticated role
grant select, update on public.tenants to authenticated;
grant select on public.tenant_members to authenticated;
grant select, insert, update, delete on public.catalog_items to authenticated;
grant select, insert, update, delete on public.delivery_zones to authenticated;
grant select, insert, update on public.tenant_orders to authenticated;
grant select on public.payment_events to authenticated;

-- Explicit read-only grants for anon on public storefront catalog & zones
grant select on public.catalog_items to anon;
grant select on public.delivery_zones to anon;

-- Revoke anon access to private tables
revoke all on public.tenant_members from anon;
revoke all on public.tenant_orders from anon;
revoke all on public.payment_events from anon;

-- RLS Policies: public.tenants
drop policy if exists tenants_select_anon on public.tenants;
create policy tenants_select_anon on public.tenants
  for select to anon
  using (is_active = true);

drop policy if exists tenants_select_member on public.tenants;
create policy tenants_select_member on public.tenants
  for select to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = tenants.id
        and tm.user_id = (select auth.uid())
    )
  );

drop policy if exists tenants_update_owner on public.tenants;
create policy tenants_update_owner on public.tenants
  for update to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = tenants.id
        and tm.user_id = (select auth.uid())
        and tm.role in ('owner', 'manager')
    )
  )
  with check (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = tenants.id
        and tm.user_id = (select auth.uid())
        and tm.role in ('owner', 'manager')
    )
  );

-- RLS Policies: public.tenant_members
drop policy if exists tenant_members_select_self on public.tenant_members;
create policy tenant_members_select_self on public.tenant_members
  for select to authenticated
  using (user_id = (select auth.uid()));

-- RLS Policies: public.catalog_items
drop policy if exists catalog_items_select_anon on public.catalog_items;
create policy catalog_items_select_anon on public.catalog_items
  for select to anon
  using (
    is_available = true
    and exists (
      select 1 from public.tenants t
      where t.id = catalog_items.tenant_id
        and t.is_active = true
    )
  );

drop policy if exists catalog_items_select_member on public.catalog_items;
create policy catalog_items_select_member on public.catalog_items
  for select to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = catalog_items.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

drop policy if exists catalog_items_insert_member on public.catalog_items;
create policy catalog_items_insert_member on public.catalog_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = catalog_items.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

drop policy if exists catalog_items_update_member on public.catalog_items;
create policy catalog_items_update_member on public.catalog_items
  for update to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = catalog_items.tenant_id
        and tm.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = catalog_items.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

drop policy if exists catalog_items_delete_member on public.catalog_items;
create policy catalog_items_delete_member on public.catalog_items
  for delete to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = catalog_items.tenant_id
        and tm.user_id = (select auth.uid())
        and tm.role in ('owner', 'manager')
    )
  );

-- RLS Policies: public.delivery_zones
drop policy if exists delivery_zones_select_anon on public.delivery_zones;
create policy delivery_zones_select_anon on public.delivery_zones
  for select to anon
  using (
    is_active = true
    and exists (
      select 1 from public.tenants t
      where t.id = delivery_zones.tenant_id
        and t.is_active = true
    )
  );

drop policy if exists delivery_zones_select_member on public.delivery_zones;
create policy delivery_zones_select_member on public.delivery_zones
  for select to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = delivery_zones.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

drop policy if exists delivery_zones_insert_member on public.delivery_zones;
create policy delivery_zones_insert_member on public.delivery_zones
  for insert to authenticated
  with check (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = delivery_zones.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

drop policy if exists delivery_zones_update_member on public.delivery_zones;
create policy delivery_zones_update_member on public.delivery_zones
  for update to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = delivery_zones.tenant_id
        and tm.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = delivery_zones.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

drop policy if exists delivery_zones_delete_member on public.delivery_zones;
create policy delivery_zones_delete_member on public.delivery_zones
  for delete to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = delivery_zones.tenant_id
        and tm.user_id = (select auth.uid())
        and tm.role in ('owner', 'manager')
    )
  );

-- RLS Policies: public.tenant_orders (zero anon access)
drop policy if exists tenant_orders_select_member on public.tenant_orders;
create policy tenant_orders_select_member on public.tenant_orders
  for select to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = tenant_orders.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

drop policy if exists tenant_orders_insert_member on public.tenant_orders;
create policy tenant_orders_insert_member on public.tenant_orders
  for insert to authenticated
  with check (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = tenant_orders.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

drop policy if exists tenant_orders_update_member on public.tenant_orders;
create policy tenant_orders_update_member on public.tenant_orders
  for update to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = tenant_orders.tenant_id
        and tm.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = tenant_orders.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

-- RLS Policies: public.payment_events (zero anon access, read-only for members)
drop policy if exists payment_events_select_member on public.payment_events;
create policy payment_events_select_member on public.payment_events
  for select to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = payment_events.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

-- Seed Tenant #1: Meadowlay Farm
insert into public.tenants (
  slug, name, vertical_type, currency, timezone, whatsapp_number, owner_alert_email, daily_digest_hour, is_active
)
values (
  'meadowlay-farm',
  'Meadowlay Farm',
  'farm',
  'KES',
  'Africa/Nairobi',
  '+254113196070',
  'kirongobusiness@gmail.com',
  19,
  true
)
on conflict (slug) do update set
  name = excluded.name,
  vertical_type = excluded.vertical_type,
  whatsapp_number = excluded.whatsapp_number,
  owner_alert_email = excluded.owner_alert_email,
  is_active = excluded.is_active;

-- Seed Meadowlay Farm + Kabudho Springs Catalog Items
with t as (select id from public.tenants where slug = 'meadowlay-farm')
insert into public.catalog_items (
  tenant_id, sku, name, category, unit, price_kes, stock_qty, is_available, is_featured, sort_order, notes
)
select
  t.id, v.sku, v.name, v.category, v.unit, v.price_kes, v.stock_qty, v.is_available, v.is_featured, v.sort_order, v.notes
from t
cross join (
  values
    ('half-tray',   'Half Tray — Pasture-Raised Eggs',     'Eggs',         '15 eggs',       300, 45, true, false, 10, 'Brown or white shells, packed on delivery morning.'),
    ('full-tray',   'Full Tray — Pasture-Raised Eggs',     'Eggs',         '30 eggs',       550, 80, true, true,  20, 'Best value for families, cafés, and bakers.'),
    ('weekly-tray', 'Weekly Tray Subscription',            'Eggs',         '30 eggs / wk',  520, 30, true, false, 30, 'Delivered every Saturday; pause or skip anytime.'),
    ('water-500ml', 'Kabudho Springs 500 ml (Case of 12)', 'Spring Water', 'case of 12',    480, 40, true, false, 40, 'Classic or sports cap.'),
    ('water-5l',    'Kabudho Springs 5 L Family Bottle',   'Spring Water', '5 litres',      180, 60, true, false, 50, 'Room temperature or chilled.'),
    ('water-18l',   'Kabudho Springs 18 L Dispenser',      'Spring Water', '18 litres',     450, 25, true, true,  60, 'Refill exchange or dispenser-ready.')
) as v(sku, name, category, unit, price_kes, stock_qty, is_available, is_featured, sort_order, notes)
on conflict (tenant_id, sku) do nothing;

-- Seed Nairobi & Kiambu Delivery Zones
with t as (select id from public.tenants where slug = 'meadowlay-farm')
insert into public.delivery_zones (
  tenant_id, name, delivery_fee_kes, min_order_kes, eta_label, is_active, sort_order
)
select
  t.id, v.name, v.delivery_fee_kes, v.min_order_kes, v.eta_label, v.is_active, v.sort_order
from t
cross join (
  values
    ('Westlands',              150, 500, 'Wed & Sat · 9am–1pm',   true, 10),
    ('Kilimani & Kileleshwa',  150, 500, 'Wed & Sat · 10am–2pm',  true, 20),
    ('Lavington',              150, 500, 'Wed & Sat · 10am–2pm',  true, 30),
    ('Karen',                  250, 800, 'Wed & Sat · 1pm–5pm',   true, 40),
    ('Runda & Gigiri',         200, 550, 'Wed & Sat · 9am–1pm',   true, 50),
    ('Parklands & Ruaka',      150, 500, 'Wed & Sat · 9am–12pm',  true, 60),
    ('Ngong Road',             200, 550, 'Wed & Sat · 12pm–4pm',  true, 70),
    ('Limuru & Kiambu Town',   100, 300, 'Same-day · 9am–5pm',    true, 80)
) as v(name, delivery_fee_kes, min_order_kes, eta_label, is_active, sort_order)
on conflict (tenant_id, name) do nothing;
