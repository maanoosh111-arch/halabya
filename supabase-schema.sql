-- Supabase SQL Schema for حلبية للمشويات والمأكولات
-- Run this in your Supabase SQL Editor when connecting Supabase persistence.

create table if not exists store_settings (
  id text primary key,
  is_open boolean not null default true,
  open_time text not null default '11:00 ص',
  close_time text not null default '02:00 ص',
  customer_note text not null default '',
  delivery_fee numeric not null default 25,
  transfer_number text not null default '0123456789',
  support_number text not null default '0 12 3456789',
  auto_schedule_enabled boolean not null default false,
  schedule_country text not null default 'مصر',
  schedule_city text not null default 'القاهرة',
  schedule_timezone text not null default 'Africa/Cairo',
  profit_reset_at timestamptz null,
  admin_pin_hash text null,
  updated_at timestamptz not null default now()
);

alter table public.store_settings
  add column if not exists support_number text not null default '0 12 3456789',
  add column if not exists auto_schedule_enabled boolean not null default false,
  add column if not exists schedule_country text not null default 'مصر',
  add column if not exists schedule_city text not null default 'القاهرة',
  add column if not exists schedule_timezone text not null default 'Africa/Cairo';

create table if not exists orders (
  id text primary key,
  order_code text not null unique,
  status text not null default 'Pending',
  rejection_reason text not null default '',
  is_archived boolean not null default false,
  is_deleted_from_archive boolean not null default false,
  is_paid boolean not null default false,
  customer_name text not null,
  customer_phone text not null,
  delivery_address text not null,
  delivery_notes text not null default '',
  payment_method text not null,
  sender_wallet_phone text not null default '',
  receipt_image text not null default '',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric not null default 0,
  delivery_fee numeric not null default 0,
  grand_total numeric not null default 0,
  total_profit numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz null
);

create index if not exists idx_orders_created_at on orders (created_at desc);
create index if not exists idx_orders_status on orders (status);
create index if not exists idx_orders_customer_phone on orders (customer_phone);

-- Security & permissions: lock down anon/authenticated access and grant full access to backend service_role
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;

revoke all on table public.store_settings from anon, authenticated;
revoke all on table public.orders from anon, authenticated;

grant usage on schema public to service_role;
grant all on table public.store_settings to service_role;
grant all on table public.orders to service_role;

create table if not exists daily_deals (
  id text primary key,
  name text not null,
  description text not null,
  image_url text not null,
  price numeric not null,
  original_price numeric not null,
  duration_hours numeric not null,
  is_archived boolean not null default false,
  archive_reason text not null default '',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  archived_at timestamptz null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_daily_deals_expires_at on daily_deals (expires_at desc);
create index if not exists idx_daily_deals_archived on daily_deals (is_archived, created_at desc);

alter table public.daily_deals enable row level security;
revoke all on table public.daily_deals from anon, authenticated;
grant all on table public.daily_deals to service_role;

