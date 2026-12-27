-- Storefront orders land in tenant_orders for the Owner Portal.
-- Additive only. Prices, fees, stock and payment status are decided here, not by the customer.

alter table public.tenant_orders
  add column if not exists client_request_id text,
  add column if not exists delivery_area text,
  add column if not exists customer_email text;

create unique index if not exists tenant_orders_tenant_request_uidx
  on public.tenant_orders (tenant_id, client_request_id)
  where client_request_id is not null;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.place_storefront_order(
  p_tenant_slug text,
  p_product_id text,
  p_quantity integer,
  p_zone_id uuid,
  p_name text,
  p_phone text,
  p_email text,
  p_address text,
  p_option text,
  p_delivery_day text,
  p_notes text,
  p_request_id text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tenant public.tenants%rowtype;
  v_sku text;
  v_item public.catalog_items%rowtype;
  v_zone public.delivery_zones%rowtype;
  v_qty integer;
  v_subtotal integer;
  v_fee integer;
  v_total integer;
  v_code text;
  v_existing public.tenant_orders%rowtype;
  v_notes text;
begin
  if p_tenant_slug is distinct from 'meadowlay-farm' then
    return jsonb_build_object('ok', false, 'error', 'This shop cannot take that order.');
  end if;

  select * into v_tenant
  from public.tenants
  where slug = 'meadowlay-farm' and is_active = true;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'This shop is not taking orders right now.');
  end if;

  if p_request_id is null or p_request_id !~ '^[A-Za-z0-9_-]{8,80}$' then
    return jsonb_build_object('ok', false, 'error', 'Please try placing the order again.');
  end if;

  select * into v_existing
  from public.tenant_orders
  where tenant_id = v_tenant.id and client_request_id = p_request_id;

  if found then
    return jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'order_code', v_existing.order_code,
      'created_at', v_existing.created_at,
      'customer_name', v_existing.customer_name,
      'customer_phone', v_existing.customer_phone,
      'items', v_existing.items,
      'subtotal_kes', v_existing.subtotal_kes,
      'delivery_fee_kes', v_existing.delivery_fee_kes,
      'total_kes', v_existing.total_kes,
      'delivery_area', v_existing.delivery_area,
      'payment_status', v_existing.payment_status,
      'order_status', v_existing.order_status
    );
  end if;

  v_qty := coalesce(p_quantity, 0);
  if v_qty < 1 or v_qty > 50 then
    return jsonb_build_object('ok', false, 'error', 'Choose a quantity between 1 and 50.');
  end if;

  if length(trim(coalesce(p_name, ''))) < 2 or length(trim(coalesce(p_phone, ''))) < 7 then
    return jsonb_build_object('ok', false, 'error', 'Please enter your name and phone number.');
  end if;

  v_sku := case trim(coalesce(p_product_id, ''))
    when 'half-tray' then 'half-tray'
    when 'tray' then 'full-tray'
    when 'full-tray' then 'full-tray'
    when 'weekly' then 'weekly-tray'
    when 'weekly-tray' then 'weekly-tray'
    when 'water-500ml' then 'water-500ml'
    when 'water-5l' then 'water-5l'
    when 'water-18l' then 'water-18l'
    else null
  end;

  if v_sku is null then
    return jsonb_build_object('ok', false, 'error', 'Pick a product.');
  end if;

  select * into v_item
  from public.catalog_items
  where tenant_id = v_tenant.id and sku = v_sku
  for update;

  if not found or v_item.is_available = false then
    return jsonb_build_object('ok', false, 'error', 'That item is sold out today.');
  end if;

  if v_item.stock_qty is not null and v_item.stock_qty < v_qty then
    return jsonb_build_object('ok', false, 'error', 'There is not enough stock for that quantity today.');
  end if;

  select * into v_zone
  from public.delivery_zones
  where id = p_zone_id and tenant_id = v_tenant.id and is_active = true;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Choose a delivery area that is open today.');
  end if;

  v_subtotal := v_item.price_kes * v_qty;
  if v_subtotal < v_zone.min_order_kes then
    return jsonb_build_object(
      'ok', false,
      'error', 'Orders to ' || v_zone.name || ' need at least KSh ' || v_zone.min_order_kes || ' before delivery.'
    );
  end if;

  v_fee := v_zone.delivery_fee_kes;
  v_total := v_subtotal + v_fee;
  v_code := 'ORD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  v_notes := nullif(trim(concat_ws(' · ',
    nullif(trim(coalesce(p_notes, '')), ''),
    case when nullif(trim(coalesce(p_delivery_day, '')), '') is null then null else 'Preferred day: ' || trim(p_delivery_day) end,
    case when nullif(trim(coalesce(p_option, '')), '') is null then null else 'Option: ' || trim(p_option) end
  )), '');

  insert into public.tenant_orders (
    tenant_id, order_code, channel, customer_name, customer_phone, customer_email,
    delivery_zone_id, delivery_area, delivery_address, items,
    subtotal_kes, delivery_fee_kes, total_kes,
    payment_status, order_status, notes, client_request_id
  ) values (
    v_tenant.id,
    v_code,
    'web',
    left(trim(p_name), 80),
    left(trim(p_phone), 30),
    nullif(left(trim(coalesce(p_email, '')), 120), ''),
    v_zone.id,
    v_zone.name,
    nullif(left(trim(coalesce(p_address, '')), 240), ''),
    jsonb_build_array(jsonb_build_object(
      'sku', v_item.sku,
      'product_id', trim(p_product_id),
      'name', v_item.name,
      'qty', v_qty,
      'unit_price_kes', v_item.price_kes,
      'option', nullif(trim(coalesce(p_option, '')), '')
    )),
    v_subtotal,
    v_fee,
    v_total,
    'unpaid',
    'new',
    v_notes,
    p_request_id
  );

  if v_item.stock_qty is not null then
    update public.catalog_items
    set stock_qty = stock_qty - v_qty,
        is_available = case when stock_qty - v_qty <= 0 then false else is_available end
    where id = v_item.id;
  end if;

  insert into public.orders (
    id, name, phone, email, product_id, product_name, option, quantity,
    unit_price, total, area, address, delivery_day, notes, status, demo
  ) values (
    v_code,
    left(trim(p_name), 80),
    left(trim(p_phone), 30),
    nullif(left(trim(coalesce(p_email, '')), 120), ''),
    trim(p_product_id),
    v_item.name,
    nullif(trim(coalesce(p_option, '')), ''),
    v_qty,
    v_item.price_kes,
    v_total,
    v_zone.name,
    nullif(left(trim(coalesce(p_address, '')), 240), ''),
    nullif(trim(coalesce(p_delivery_day, '')), ''),
    nullif(trim(coalesce(p_notes, '')), ''),
    'new',
    false
  )
  on conflict (id) do nothing;

  return jsonb_build_object(
    'ok', true,
    'duplicate', false,
    'order_code', v_code,
    'created_at', now(),
    'customer_name', left(trim(p_name), 80),
    'customer_phone', left(trim(p_phone), 30),
    'product_id', trim(p_product_id),
    'product_name', v_item.name,
    'quantity', v_qty,
    'unit_price_kes', v_item.price_kes,
    'subtotal_kes', v_subtotal,
    'delivery_fee_kes', v_fee,
    'total_kes', v_total,
    'delivery_area', v_zone.name,
    'payment_status', 'unpaid',
    'order_status', 'new'
  );
exception
  when unique_violation then
    select * into v_existing
    from public.tenant_orders
    where tenant_id = v_tenant.id and client_request_id = p_request_id;
    if found then
      return jsonb_build_object(
        'ok', true,
        'duplicate', true,
        'order_code', v_existing.order_code,
        'created_at', v_existing.created_at,
        'customer_name', v_existing.customer_name,
        'customer_phone', v_existing.customer_phone,
        'items', v_existing.items,
        'subtotal_kes', v_existing.subtotal_kes,
        'delivery_fee_kes', v_existing.delivery_fee_kes,
        'total_kes', v_existing.total_kes,
        'delivery_area', v_existing.delivery_area,
        'payment_status', v_existing.payment_status,
        'order_status', v_existing.order_status
      );
    end if;
    return jsonb_build_object('ok', false, 'error', 'Please try placing the order again.');
end;
$$;

revoke all on function private.place_storefront_order(text, text, integer, uuid, text, text, text, text, text, text, text, text) from public, anon, authenticated;

-- Callable only with the server key. Not granted to customers or signed-in staff.
create or replace function public.place_storefront_order(
  p_tenant_slug text,
  p_product_id text,
  p_quantity integer,
  p_zone_id uuid,
  p_name text,
  p_phone text,
  p_email text,
  p_address text,
  p_option text,
  p_delivery_day text,
  p_notes text,
  p_request_id text
) returns jsonb
language sql
security definer
set search_path = ''
as $$
  select private.place_storefront_order(
    p_tenant_slug, p_product_id, p_quantity, p_zone_id, p_name, p_phone, p_email,
    p_address, p_option, p_delivery_day, p_notes, p_request_id
  );
$$;

revoke all on function public.place_storefront_order(text, text, integer, uuid, text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.place_storefront_order(text, text, integer, uuid, text, text, text, text, text, text, text, text) to service_role;

-- Customers should not be able to change stock or zones even if a policy were added later.
revoke insert, update, delete, truncate on public.catalog_items from anon;
revoke insert, update, delete, truncate on public.delivery_zones from anon;
