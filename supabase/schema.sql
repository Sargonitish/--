-- Run this in your Supabase Dashboard -> SQL Editor
create table if not exists public.site_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  id text primary key,
  username text unique not null,
  password_hash text not null,
  totp_secret text,
  updated_at timestamptz not null default now()
);

-- Grant table privileges to Supabase API roles
grant usage on schema public to anon, authenticated, service_role;
grant select on public.site_content to anon, authenticated;
grant select, insert, update, delete on public.site_content to service_role;
grant select, insert, update, delete on public.admin_users to service_role;

-- Enable Row Level Security
alter table public.site_content enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "Allow public read of site_content" on public.site_content;
create policy "Allow public read of site_content"
  on public.site_content
  for select
  using (true);
