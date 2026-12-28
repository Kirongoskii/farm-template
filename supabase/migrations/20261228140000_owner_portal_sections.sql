-- Owner portal sections: automations, inventory supplies, stock history, expenses, reminder consent.
-- Additive only. Shared database.

alter table public.catalog_items
  add column if not exists low_stock_level integer check (low_stock_level is null or low_stock_level >= 0);

create table if not exists public.farm_supplies (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  category text not null default 'Supplies',
  unit text not null default 'units',
  quantity numeric(12,2) not null default 0 check (quantity >= 0),
  low_stock_level numeric(12,2) check (low_stock_level is null or low_stock_level >= 0),
  notes text,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists farm_supplies_tenant_idx on public.farm_supplies (tenant_id, name);

create table if not exists public.stock_change_log (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  item_kind text not null check (item_kind in ('product', 'supply')),
  item_id uuid,
  item_name text not null,
  before_qty numeric(12,2),
  after_qty numeric(12,2),
  reason text not null default 'Stock updated',
  changed_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists stock_change_log_tenant_created_idx on public.stock_change_log (tenant_id, created_at desc);

create table if not exists public.farm_expenses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  spent_on date not null default (now() at time zone 'Africa/Nairobi')::date,
  category text not null,
  description text,
  amount_kes integer not null check (amount_kes > 0),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists farm_expenses_tenant_date_idx on public.farm_expenses (tenant_id, spent_on desc);

create table if not exists public.tenant_automation_settings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  automation_key text not null check (automation_key in ('new_order_email', 'daily_summary', 'delivery_list', 'low_stock', 'reorder_reminder')),
  enabled boolean not null default false,
  run_hour integer not null default 19 check (run_hour between 0 and 23),
  weekdays integer[] not null default '{}',
  recipient_email text,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  unique (tenant_id, automation_key)
);

create table if not exists public.tenant_automation_runs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  automation_key text not null,
  trigger_kind text not null check (trigger_kind in ('manual', 'schedule', 'order')),
  status text not null check (status in ('success', 'failed', 'skipped')),
  detail text,
  recipient_email text,
  created_at timestamptz not null default now()
);
create index if not exists tenant_automation_runs_tenant_created_idx on public.tenant_automation_runs (tenant_id, created_at desc);

create table if not exists public.customer_reminder_consent (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  phone text not null,
  customer_name text,
  consented boolean not null default false,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  unique (tenant_id, phone)
);

create table if not exists public.automation_scheduler_secret (
  id integer primary key default 1 check (id = 1),
  secret text not null,
  created_at timestamptz not null default now()
);
insert into public.automation_scheduler_secret (id, secret)
values (1, encode(gen_random_bytes(32), 'hex'))
on conflict (id) do nothing;

alter table public.farm_supplies enable row level security;
alter table public.stock_change_log enable row level security;
alter table public.farm_expenses enable row level security;
alter table public.tenant_automation_settings enable row level security;
alter table public.tenant_automation_runs enable row level security;
alter table public.customer_reminder_consent enable row level security;
alter table public.automation_scheduler_secret enable row level security;

create or replace function public.is_tenant_member(p_tenant uuid)
returns boolean language sql stable security invoker set search_path = public as $$
  select exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = p_tenant and tm.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_tenant_owner(p_tenant uuid)
returns boolean language sql stable security invoker set search_path = public as $$
  select exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = p_tenant and tm.user_id = (select auth.uid()) and tm.role = 'owner'
  );
$$;

revoke all on function public.is_tenant_member(uuid) from public, anon;
revoke all on function public.is_tenant_owner(uuid) from public, anon;
grant execute on function public.is_tenant_member(uuid) to authenticated;
grant execute on function public.is_tenant_owner(uuid) to authenticated;

-- supplies and stock history: tenant members
drop policy if exists farm_supplies_member on public.farm_supplies;
create policy farm_supplies_member on public.farm_supplies for all to authenticated
  using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));

drop policy if exists stock_change_log_member on public.stock_change_log;
create policy stock_change_log_member on public.stock_change_log for select to authenticated
  using (public.is_tenant_member(tenant_id));

-- financial and automation settings: owners only
drop policy if exists farm_expenses_owner on public.farm_expenses;
create policy farm_expenses_owner on public.farm_expenses for all to authenticated
  using (public.is_tenant_owner(tenant_id)) with check (public.is_tenant_owner(tenant_id));

drop policy if exists tenant_automation_settings_owner on public.tenant_automation_settings;
create policy tenant_automation_settings_owner on public.tenant_automation_settings for all to authenticated
  using (public.is_tenant_owner(tenant_id)) with check (public.is_tenant_owner(tenant_id));

drop policy if exists tenant_automation_runs_owner on public.tenant_automation_runs;
create policy tenant_automation_runs_owner on public.tenant_automation_runs for select to authenticated
  using (public.is_tenant_owner(tenant_id));

drop policy if exists customer_reminder_consent_owner on public.customer_reminder_consent;
create policy customer_reminder_consent_owner on public.customer_reminder_consent for all to authenticated
  using (public.is_tenant_owner(tenant_id)) with check (public.is_tenant_owner(tenant_id));

revoke all on public.farm_supplies, public.stock_change_log, public.farm_expenses, public.tenant_automation_settings, public.tenant_automation_runs, public.customer_reminder_consent, public.automation_scheduler_secret from anon, authenticated;
grant select, insert, update, delete on public.farm_supplies to authenticated;
grant select on public.stock_change_log to authenticated;
grant select, insert, update, delete on public.farm_expenses to authenticated;
grant select, insert, update on public.tenant_automation_settings to authenticated;
grant select on public.tenant_automation_runs to authenticated;
grant select, insert, update, delete on public.customer_reminder_consent to authenticated;

create or replace function public.log_catalog_stock_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_reason text := 'Stock updated';
begin
  if tg_op = 'INSERT' then
    if new.stock_qty is null then return new; end if;
    insert into public.stock_change_log (tenant_id, item_kind, item_id, item_name, before_qty, after_qty, reason, changed_by)
    values (new.tenant_id, 'product', new.id, new.name, null, new.stock_qty, 'Product added', new.updated_by);
    return new;
  end if;
  if new.stock_qty is not distinct from old.stock_qty then return new; end if;
  if new.stock_qty is not null and old.stock_qty is not null and new.stock_qty < old.stock_qty then
    v_reason := 'Stock reduced';
  elsif old.stock_qty is null or (new.stock_qty is not null and new.stock_qty > old.stock_qty) then
    v_reason := 'Stock increased';
  end if;
  insert into public.stock_change_log (tenant_id, item_kind, item_id, item_name, before_qty, after_qty, reason, changed_by)
  values (new.tenant_id, 'product', new.id, new.name, old.stock_qty, new.stock_qty, v_reason, new.updated_by);
  return new;
end;
$$;

drop trigger if exists catalog_items_log_stock on public.catalog_items;
create trigger catalog_items_log_stock
  after insert or update of stock_qty on public.catalog_items
  for each row execute function public.log_catalog_stock_change();

create or replace function public.log_supply_stock_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.stock_change_log (tenant_id, item_kind, item_id, item_name, before_qty, after_qty, reason, changed_by)
    values (new.tenant_id, 'supply', new.id, new.name, null, new.quantity, 'Supply added', new.updated_by);
    return new;
  end if;
  if new.quantity is not distinct from old.quantity then return new; end if;
  insert into public.stock_change_log (tenant_id, item_kind, item_id, item_name, before_qty, after_qty, reason, changed_by)
  values (new.tenant_id, 'supply', new.id, new.name, old.quantity, new.quantity, case when new.quantity > old.quantity then 'Supply increased' else 'Supply reduced' end, new.updated_by);
  return new;
end;
$$;

drop trigger if exists farm_supplies_log_stock on public.farm_supplies;
create trigger farm_supplies_log_stock
  after insert or update of quantity on public.farm_supplies
  for each row execute function public.log_supply_stock_change();

revoke all on function public.log_catalog_stock_change() from public, anon, authenticated;
revoke all on function public.log_supply_stock_change() from public, anon, authenticated;

insert into public.tenant_automation_settings (tenant_id, automation_key, enabled, run_hour, weekdays, recipient_email)
select t.id, k.key, k.enabled, k.run_hour, k.weekdays, t.owner_alert_email
from public.tenants t
cross join (values
  ('new_order_email', true, 0, '{}'::integer[]),
  ('daily_summary', false, 19, '{}'::integer[]),
  ('delivery_list', false, 7, '{3,6}'::integer[]),
  ('low_stock', false, 8, '{}'::integer[]),
  ('reorder_reminder', false, 10, '{5}'::integer[])
) as k(key, enabled, run_hour, weekdays)
where t.slug = 'meadowlay-farm'
on conflict (tenant_id, automation_key) do nothing;
