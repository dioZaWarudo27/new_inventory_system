-- Run this in Supabase SQL editor to create schema
create table if not exists categories (
  name text primary key
);

create table if not exists items (
  id text primary key,
  sku text not null,
  name text not null,
  category text not null references categories(name) on delete cascade,
  stock int not null default 0,
  minStock int not null default 0,
  maxStock int not null default 0,
  status text not null,
  lastUpdated date not null,
  value numeric not null
);

create table if not exists sales (
  id text primary key,
  productId text references items(id) on delete set null,
  category text not null references categories(name) on delete cascade,
  qty int not null,
  unitPrice numeric not null,
  dateISO date not null
);

create index if not exists sales_date_idx on sales(dateISO);

-- Enable RLS and permissive policies for dev
alter table categories enable row level security;
alter table items enable row level security;
alter table sales enable row level security;

create policy if not exists "dev read" on categories for select using (true);
create policy if not exists "dev write" on categories for insert with check (true);
create policy if not exists "dev update" on categories for update using (true) with check (true);
create policy if not exists "dev delete" on categories for delete using (true);

create policy if not exists "dev read" on items for select using (true);
create policy if not exists "dev write" on items for insert with check (true);
create policy if not exists "dev update" on items for update using (true) with check (true);
create policy if not exists "dev delete" on items for delete using (true);

create policy if not exists "dev read" on sales for select using (true);
create policy if not exists "dev write" on sales for insert with check (true);
create policy if not exists "dev update" on sales for update using (true) with check (true);
create policy if not exists "dev delete" on sales for delete using (true);

