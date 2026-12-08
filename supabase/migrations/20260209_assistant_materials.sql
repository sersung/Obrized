create table if not exists material_lists (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  project_id text default '', project_name text default '', title text default '',
  source text default 'manual', status text default 'draft',
  items jsonb default '[]', total double precision default 0, notes text default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists assistant_profiles (
  id text primary key default gen_random_uuid()::text, user_email text not null unique,
  trade text default '', province text default '', services text default '',
  typical_projects text default '', preferences text default '',
  onboarded boolean default false, updated_at timestamptz not null default now()
);
create table if not exists assistant_messages (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  role text not null, content text default '', tool_calls jsonb,
  created_at timestamptz not null default now()
);
create table if not exists ai_usage (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  month text not null, count integer default 0, unique (user_email, month)
);
alter table material_lists enable row level security;
alter table assistant_profiles enable row level security;
alter table assistant_messages enable row level security;
alter table ai_usage enable row level security;
create index if not exists idx_materials_user on material_lists(user_email);
create index if not exists idx_assistmsg_user on assistant_messages(user_email, created_at);
