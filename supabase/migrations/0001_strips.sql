-- Strips: maps share slugs to storage objects.
create table public.strips (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- RLS on with no policies: anon/authenticated can do nothing directly.
-- All reads/writes go through server code using the service role.
alter table public.strips enable row level security;
