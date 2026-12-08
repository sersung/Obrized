create table if not exists auth_tokens (
  id text primary key default gen_random_uuid()::text, email text not null,
  type text not null check (type in ('reset','verify')), token_hash text not null,
  expires_at timestamptz not null, used boolean default false, created_at timestamptz not null default now()
);
alter table auth_tokens enable row level security;
create index if not exists idx_auth_tokens_hash on auth_tokens(token_hash);
create index if not exists idx_auth_tokens_email on auth_tokens(email, type);
alter table profiles add column if not exists email_verified boolean default false;
-- usuários que já existiam antes da verificação são considerados verificados
update profiles set email_verified = true where email_verified is not true;
