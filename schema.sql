-- Run this in Supabase SQL Editor. After inserting an admin, enable Auth and set policies.
create table if not exists public.yakoot_products(
 id uuid primary key default gen_random_uuid(), name text not null, category text not null default 'منتجات', price numeric not null default 0, old_price numeric default 0, stock integer not null default 0, sizes text default '', colors text default '', image_url text default '', description text default '', created_at timestamptz not null default now()
);
create table if not exists public.yakoot_orders(
 id uuid primary key default gen_random_uuid(), customer_name text not null, phone text not null, phone2 text, governorate text not null, area text not null, address text not null, notes text, total numeric not null, items jsonb not null default '[]', status text not null default 'new', created_at timestamptz not null default now()
);
create table if not exists public.yakoot_admins(user_id uuid primary key references auth.users(id) on delete cascade);
create or replace function public.yakoot_is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from yakoot_admins where user_id=auth.uid()); $$;
alter table yakoot_products enable row level security;alter table yakoot_orders enable row level security;alter table yakoot_admins enable row level security;
drop policy if exists "public can read products" on yakoot_products;create policy "public can read products" on yakoot_products for select using(true);
drop policy if exists "admin manages products" on yakoot_products;create policy "admin manages products" on yakoot_products for all to authenticated using(yakoot_is_admin()) with check(yakoot_is_admin());
drop policy if exists "public can place orders" on yakoot_orders;create policy "public can place orders" on yakoot_orders for insert to anon,authenticated with check(total>=0);
drop policy if exists "admin reads manages orders" on yakoot_orders;create policy "admin reads manages orders" on yakoot_orders for all to authenticated using(yakoot_is_admin()) with check(yakoot_is_admin());
drop policy if exists "admin sees admins" on yakoot_admins;create policy "admin sees admins" on yakoot_admins for select to authenticated using(yakoot_is_admin());
-- Admin bootstrap (run after creating the admin account in Supabase Auth):
-- insert into public.yakoot_admins(user_id) values ('PASTE-ADMIN-USER-UUID');
