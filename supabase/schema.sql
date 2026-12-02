-- Fuse CMS stores its current content document in a single JSONB row.
-- The CMS API accesses this table server-side with a Supabase secret key.
create table if not exists public.cms_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  constraint cms_state_primary_row check (id = 'primary')
);

alter table public.cms_state enable row level security;
revoke all on table public.cms_state from anon, authenticated;
grant all on table public.cms_state to service_role;
