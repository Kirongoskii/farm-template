-- Photo stock entry: confirmed saves and undo. Additive only.

create table if not exists public.stock_photo_batches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  request_id text not null,
  created_by uuid,
  apply_mode text not null check (apply_mode in ('add', 'replace')),
  changes jsonb not null default '[]'::jsonb,
  undone_at timestamptz,
  created_at timestamptz not null default now(),
  unique (tenant_id, request_id)
);

create index if not exists stock_photo_batches_tenant_created_idx
  on public.stock_photo_batches (tenant_id, created_at desc);

alter table public.stock_photo_batches enable row level security;

drop policy if exists stock_photo_batches_select_member on public.stock_photo_batches;
create policy stock_photo_batches_select_member on public.stock_photo_batches
  for select to authenticated
  using (
    exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = stock_photo_batches.tenant_id
        and tm.user_id = (select auth.uid())
    )
  );

revoke all on public.stock_photo_batches from anon, authenticated;
grant select on public.stock_photo_batches to authenticated;

create or replace function public.apply_stock_photo_batch(
  p_tenant_id uuid,
  p_request_id text,
  p_mode text,
  p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.stock_photo_batches%rowtype;
  v_item jsonb;
  v_id uuid;
  v_qty integer;
  v_expected integer;
  v_expected_null boolean;
  v_row public.catalog_items%rowtype;
  v_before integer;
  v_after integer;
  v_changes jsonb := '[]'::jsonb;
  v_batch_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please sign in again.');
  end if;
  if not exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = p_tenant_id and tm.user_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'error', 'You do not have access to this stock board.');
  end if;
  if p_mode not in ('add', 'replace') then
    return jsonb_build_object('ok', false, 'error', 'Choose whether to add or replace the counts.');
  end if;
  if p_request_id is null or length(p_request_id) < 8 or length(p_request_id) > 80 then
    return jsonb_build_object('ok', false, 'error', 'This save could not be confirmed. Please try again.');
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 40 then
    return jsonb_build_object('ok', false, 'error', 'Add at least one product before saving.');
  end if;

  select * into v_existing
  from public.stock_photo_batches
  where tenant_id = p_tenant_id and request_id = p_request_id;
  if found then
    return jsonb_build_object('ok', true, 'duplicate', true, 'batch_id', v_existing.id, 'changes', v_existing.changes, 'undone', v_existing.undone_at is not null);
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    begin
      v_id := (v_item->>'id')::uuid;
      v_qty := (v_item->>'quantity')::integer;
    exception when others then
      return jsonb_build_object('ok', false, 'error', 'One of the products or quantities is not valid.');
    end;
    if v_qty is null or v_qty < 0 or v_qty > 100000 then
      return jsonb_build_object('ok', false, 'error', 'Each quantity must be a whole number from 0 to 100000.');
    end if;

    select * into v_row
    from public.catalog_items
    where id = v_id and tenant_id = p_tenant_id
    for update;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'One of the products is not on this stock board.');
    end if;

    v_before := v_row.stock_qty;
    if p_mode = 'replace' then
      v_expected_null := coalesce((v_item->>'expected_null')::boolean, false);
      if v_expected_null then
        if v_before is not null then
          return jsonb_build_object('ok', false, 'conflict', true, 'error', v_row.name || ' changed while you were reviewing. Check the latest count and save again.');
        end if;
      else
        begin
          v_expected := (v_item->>'expected_stock')::integer;
        exception when others then
          return jsonb_build_object('ok', false, 'error', 'The current count for ' || v_row.name || ' could not be checked.');
        end;
        if v_expected is null or v_before is distinct from v_expected then
          return jsonb_build_object('ok', false, 'conflict', true, 'error', v_row.name || ' changed while you were reviewing. Check the latest count and save again.');
        end if;
      end if;
      v_after := v_qty;
    else
      v_after := coalesce(v_before, 0) + v_qty;
    end if;

    update public.catalog_items
    set stock_qty = v_after,
        is_available = case when v_after <= 0 then false else is_available end,
        updated_by = v_uid
    where id = v_id and tenant_id = p_tenant_id;

    v_changes := v_changes || jsonb_build_array(jsonb_build_object(
      'id', v_id,
      'name', v_row.name,
      'before', v_before,
      'after', v_after
    ));
  end loop;

  insert into public.stock_photo_batches (tenant_id, request_id, created_by, apply_mode, changes)
  values (p_tenant_id, p_request_id, v_uid, p_mode, v_changes)
  returning id into v_batch_id;

  return jsonb_build_object('ok', true, 'duplicate', false, 'batch_id', v_batch_id, 'changes', v_changes, 'undone', false);
exception
  when unique_violation then
    select * into v_existing
    from public.stock_photo_batches
    where tenant_id = p_tenant_id and request_id = p_request_id;
    return jsonb_build_object('ok', true, 'duplicate', true, 'batch_id', v_existing.id, 'changes', v_existing.changes, 'undone', v_existing.undone_at is not null);
end;
$$;

create or replace function public.undo_stock_photo_batch(
  p_tenant_id uuid,
  p_batch_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_batch public.stock_photo_batches%rowtype;
  v_change jsonb;
  v_id uuid;
  v_before integer;
  v_after integer;
  v_delta integer;
  v_current integer;
  v_next integer;
  v_restored jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please sign in again.');
  end if;
  if not exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = p_tenant_id and tm.user_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'error', 'You do not have access to this stock board.');
  end if;

  select * into v_batch
  from public.stock_photo_batches
  where id = p_batch_id and tenant_id = p_tenant_id
  for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'That stock update could not be found.');
  end if;
  if v_batch.undone_at is not null then
    return jsonb_build_object('ok', true, 'duplicate', true, 'changes', v_batch.changes);
  end if;

  for v_change in select value from jsonb_array_elements(v_batch.changes)
  loop
    v_id := (v_change->>'id')::uuid;
    v_before := nullif(v_change->>'before', '')::integer;
    v_after := (v_change->>'after')::integer;
    v_delta := v_after - coalesce(v_before, 0);

    select stock_qty into v_current
    from public.catalog_items
    where id = v_id and tenant_id = p_tenant_id
    for update;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'One of the products is no longer on this stock board.');
    end if;

    v_next := coalesce(v_current, 0) - v_delta;
    if v_next < 0 then
      v_next := 0;
    end if;

    update public.catalog_items
    set stock_qty = case when v_before is null and v_batch.apply_mode = 'add' and v_delta = coalesce(v_current, 0) then null else v_next end,
        updated_by = v_uid
    where id = v_id and tenant_id = p_tenant_id;

    v_restored := v_restored || jsonb_build_array(jsonb_build_object('id', v_id, 'name', v_change->>'name', 'stock_qty', v_next));
  end loop;

  update public.stock_photo_batches
  set undone_at = now()
  where id = v_batch.id;

  return jsonb_build_object('ok', true, 'duplicate', false, 'changes', v_restored);
end;
$$;

revoke all on function public.apply_stock_photo_batch(uuid, text, text, jsonb) from public, anon;
revoke all on function public.undo_stock_photo_batch(uuid, uuid) from public, anon;
grant execute on function public.apply_stock_photo_batch(uuid, text, text, jsonb) to authenticated;
grant execute on function public.undo_stock_photo_batch(uuid, uuid) to authenticated;
