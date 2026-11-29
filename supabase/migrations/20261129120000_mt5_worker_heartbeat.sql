-- Track the last authenticated heartbeat from the Windows MT5 execution worker.
create table if not exists public.mt5_worker_heartbeats (
  worker_id text primary key,
  last_seen_at timestamptz not null default now(),
  version text,
  status text not null default 'ONLINE' check (status in ('ONLINE','OFFLINE'))
);
alter table public.mt5_worker_heartbeats enable row level security;
revoke all on public.mt5_worker_heartbeats from anon, authenticated;
grant all on public.mt5_worker_heartbeats to service_role;
