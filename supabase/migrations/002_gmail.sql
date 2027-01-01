-- Private service-role state. No browser grants.
create table public.gmail_oauth_requests (
 owner uuid primary key references auth.users(id) on delete cascade,
 state_hash text unique not null, verifier text not null, expires_at timestamptz not null
);
create table public.gmail_connections (
 owner uuid primary key references auth.users(id) on delete cascade,
 secret text not null, cutoff bigint not null, cursor jsonb not null,
 version uuid not null default gen_random_uuid(),
 pending uuid, next_cursor jsonb, last_sync timestamptz,
 check ((pending is null)=(next_cursor is null))
);
alter table public.gmail_oauth_requests enable row level security;
alter table public.gmail_connections enable row level security;
revoke all on public.gmail_oauth_requests, public.gmail_connections from public, anon, authenticated;
grant select,insert,update,delete on public.gmail_oauth_requests, public.gmail_connections to service_role;
