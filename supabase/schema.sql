-- Run this in your Supabase Dashboard -> SQL Editor
create table if not exists public.site_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Grant table privileges to Supabase API roles
grant usage on schema public to anon, authenticated, service_role;
grant select on public.site_content to anon, authenticated;
grant select, insert, update, delete on public.site_content to service_role;

-- Enable Row Level Security (public read-only; service_role bypasses RLS for server writes)
alter table public.site_content enable row level security;

drop policy if exists "Allow public read of site_content" on public.site_content;
create policy "Allow public read of site_content"
  on public.site_content
  for select
  using (true);
