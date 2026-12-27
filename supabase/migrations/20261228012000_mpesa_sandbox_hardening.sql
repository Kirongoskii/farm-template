-- Sandbox M-Pesa hardening. Additive only.

alter table public.tenant_orders
  add column if not exists payment_environment text
    check (payment_environment is null or payment_environment in ('sandbox', 'production'));

create unique index if not exists tenant_orders_receipt_uidx
  on public.tenant_orders (mpesa_receipt_number)
  where mpesa_receipt_number is not null;

create unique index if not exists payment_events_callback_once_uidx
  on public.payment_events (checkout_request_id, event_type)
  where checkout_request_id is not null
    and event_type in ('stk_callback_success', 'stk_callback_failed', 'stk_query_success', 'stk_query_failed');
