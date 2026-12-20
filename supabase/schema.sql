-- Orders table for the /admin dashboard.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Then add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel -> Project -> Settings -> Environment Variables
-- and redeploy. The dashboard switches from demo mode to Supabase automatically.
-- The service role key is only used on the server. Never expose it in the browser.

create table if not exists public.orders (
  id            text primary key,
  created_at    timestamptz not null default now(),
  name          text not null,
  phone         text not null,
  email         text,
  product_id    text not null,
  product_name  text not null,
  option        text,
  quantity      integer not null default 1,
  unit_price    numeric not null default 0,
  total         numeric not null default 0,
  area          text not null,
  address       text,
  delivery_day  text,
  notes         text,
  status        text not null default 'new'
                check (status in ('new', 'confirmed', 'out_for_delivery', 'delivered', 'cancelled')),
  demo          boolean not null default false
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);

-- Only the server (service role key) reads and writes orders; block the public anon key.
alter table public.orders enable row level security;
