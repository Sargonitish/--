-- Run this once in your Supabase Dashboard -> SQL Editor
create table if not exists public.site_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (only service_role key from Next.js server can read/write, or allow public read)
alter table public.site_content enable row level security;

create policy "Allow public read of site_content"
  on public.site_content
  for select
  using (true);
