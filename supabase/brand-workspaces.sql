-- Brand workspaces: one client link, many brands, each with its own services, work and numbers, plus one shared chat.
-- Run once in Supabase > SQL Editor. Safe to run again. Adds new tables only; nothing existing is changed.
begin;

create table if not exists public.spaces (
  id uuid primary key default gen_random_uuid(),
  -- restrict: deleting a client's last project must not take their workspace with it
  client_id uuid not null references public.clients(id) on delete restrict,
  title text not null,
  token text not null unique check (token ~ '^[a-f0-9]{48}$'),
  token_active boolean not null default true,
  client_last_seen timestamptz,
  last_client_mail_at timestamptz,
  last_owner_mail_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  name text not null,
  about text,
  website text,
  logo text,
  slot int not null default 0,          -- fixed chart colour, so a brand never changes colour
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists brands_space on public.brands(space_id);

create table if not exists public.brand_services (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  kind text not null check (kind in ('branding','marketing','posting','website','custom')),
  name text not null,
  active boolean not null default true, -- removed services are hidden, not erased
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create unique index if not exists brand_services_name on public.brand_services(brand_id, lower(name));

create table if not exists public.brand_entries (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.brand_services(id) on delete cascade,
  type text not null check (type in ('post','design','report','review','page','update')),
  title text not null,
  body text,
  link text,
  platform text,
  rating int check (rating between 1 and 5),
  media text[] not null default '{}',
  status text not null default 'shared' check (status in ('draft','shared','review','changes','approved')),
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists brand_entries_service on public.brand_entries(service_id, entry_date desc);

create table if not exists public.brand_metrics (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.brand_services(id) on delete cascade,
  name text not null,
  unit text not null default 'number' check (unit in ('number','inr','percent')),
  sort int not null default 0
);
create unique index if not exists brand_metrics_name on public.brand_metrics(service_id, lower(name));

create table if not exists public.brand_points (
  metric_id uuid not null references public.brand_metrics(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  value numeric not null,
  primary key (metric_id, month)
);

create table if not exists public.space_messages (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  author text not null check (author in ('admin','client')),
  body text not null default '',
  attachments text[] not null default '{}',
  refs text[] not null default '{}',
  reply_to uuid references public.space_messages(id) on delete set null,
  seen boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists space_messages_space on public.space_messages(space_id, created_at desc);

create table if not exists public.space_activity (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  actor text not null check (actor in ('admin','client')),
  kind text not null,
  detail text,
  target text,                          -- what it opens: chat:<id>, entry:<id>, service:<id>
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists space_activity_space on public.space_activity(space_id, created_at desc);

-- Only the server (service role) may touch these. No policies = no access for browsers.
do $$
declare t text;
begin
  foreach t in array array['spaces','brands','brand_services','brand_entries','brand_metrics','brand_points','space_messages','space_activity'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

notify pgrst, 'reload schema';
commit;
