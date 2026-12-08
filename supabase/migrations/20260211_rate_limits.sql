create table if not exists rate_limits (
  id text primary key default gen_random_uuid()::text,
  key text not null unique, count integer default 0, reset_at timestamptz not null
);
alter table rate_limits enable row level security;
