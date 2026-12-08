-- BuildrAI — schema Postgres completo (Supabase). Rode no SQL Editor ou via `supabase db push`.
-- Acesso é feito SOMENTE pelo servidor (service role), que filtra por user_email/owner_email.
-- RLS ligado sem policies = anon/authenticated não leem nada direto pela API pública.

create table if not exists profiles (
  id text primary key default gen_random_uuid()::text,
  email text unique not null,
  name text default '', company text default '',
  password_hash text, provider text default 'credentials', avatar_url text,
  plan_name text default 'Free', billing_cycle text default 'monthly',
  subscription_status text default 'active',
  stripe_customer_id text, stripe_subscription_id text,
  created_at timestamptz not null default now()
);

create table if not exists estimates (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  project_name text default '', province text default 'ON', status text default 'draft',
  items jsonb default '[]', total_value double precision default 0, confidence double precision default 0,
  created_at timestamptz not null default now()
);

create table if not exists contracts (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  name text default '', contract_type text default '', counterparty text default '',
  value double precision default 0, overall_risk text default 'medium', clauses_count integer default 0,
  analysis jsonb, status text default 'analyzed', created_at timestamptz not null default now()
);

create table if not exists safety_reports (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  project_name text default '', report_type text default '', raw_transcript text default '',
  report jsonb, report_date text, created_at timestamptz not null default now()
);

create table if not exists invoices (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  invoice_number text default '', project_name text default '', province text default 'ON',
  items jsonb default '[]', subtotal double precision default 0, total double precision default 0,
  status text default 'submitted', is_proper boolean default false,
  submitted_at text, due_date text,
  wsib_uploaded boolean default false, lien_waiver_uploaded boolean default false,
  created_at timestamptz not null default now()
);

create table if not exists quotes (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  quote_number text not null, status text not null default 'draft',
  provider_company text default '', provider_name text default '', provider_email text default '',
  provider_phone text default '', provider_address text default '', provider_license text default '', provider_hst text default '',
  client_name text default '', client_company text default '', client_email text default '',
  client_phone text default '', client_address text default '',
  project_name text default '', project_address text default '', project_description text default '',
  valid_until text, items jsonb default '[]',
  subtotal double precision default 0, tax_rate double precision default 13, tax_amount double precision default 0,
  total double precision default 0, advance_percent integer default 20,
  payment_methods jsonb default '["e-transfer","cheque"]', payment_due_days integer default 30,
  late_interest_rate double precision default 2,
  include_collection_clause boolean default true, include_lien_clause boolean default true,
  custom_notes text default '', signed_at text, signed_by text, signature_data text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists clients (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  name text default '', company text default '', email text default '', phone text default '',
  address text default '', city text default '', province text default 'ON',
  notes text default '', tags jsonb default '[]', status text default 'active',
  portal_token text default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists jobs (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  client_id text default '', client_name text default '', title text default '', description text default '',
  status text default 'scheduled', priority text default 'normal', address text default '',
  scheduled_date text, completed_date text,
  estimated_hours double precision default 0, actual_hours double precision default 0, total_value double precision default 0,
  quote_id text default '', invoice_id text default '', notes text default '', assigned_to text default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists team_members (
  id text primary key default gen_random_uuid()::text, owner_email text not null,
  name text not null default '', email text default '', phone text default '',
  role text default 'technician', speciality text default '', hourly_rate double precision default 0,
  status text default 'active', created_at timestamptz not null default now()
);

create table if not exists time_entries (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  job_id text not null, worker_name text default '', work_date text not null,
  hours double precision default 0, notes text default '', created_at timestamptz not null default now()
);

create table if not exists projects (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  client_id text default '', client_name text default '', name text not null default '',
  address text default '', status text default 'planning', budget double precision default 0,
  start_date text, end_date text, progress integer default 0, notes text default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists receipts (
  id text primary key default gen_random_uuid()::text, user_email text not null,
  project_id text default '', project_name text default '', vendor text default '',
  category text default 'Materials', amount double precision default 0, tax double precision default 0,
  receipt_date text, status text default 'pending', notes text default '',
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['profiles','estimates','contracts','safety_reports','invoices','quotes','clients','jobs','team_members','time_entries','projects','receipts']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

create index if not exists idx_estimates_user on estimates(user_email);
create index if not exists idx_contracts_user on contracts(user_email);
create index if not exists idx_safety_user on safety_reports(user_email);
create index if not exists idx_invoices_user on invoices(user_email);
create index if not exists idx_quotes_user on quotes(user_email);
create index if not exists idx_clients_user on clients(user_email);
create index if not exists idx_clients_portal on clients(portal_token);
create index if not exists idx_jobs_user on jobs(user_email);
create index if not exists idx_team_owner on team_members(owner_email);
create index if not exists idx_time_user on time_entries(user_email);
create index if not exists idx_projects_user on projects(user_email);
create index if not exists idx_receipts_user on receipts(user_email);
