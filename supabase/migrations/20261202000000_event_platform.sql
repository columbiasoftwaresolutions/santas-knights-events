-- Events people organise here, and who signed up for them.
--
-- This schema is not exposed by the Supabase Data API and has no grants or policies, so
-- browsers and the anon/authenticated/service roles cannot reach it. The server is the only
-- client, and every function in src/server/events checks who is asking. RLS is on with no
-- policies as a second lock. The older public.* ingestion tables are untouched.
begin;

create schema app;
revoke all on schema app from public, anon, authenticated, service_role;

create table app.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  -- Set by hand to take an organizer and all its events offline.
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);

create table app.organization_members (
  org_id uuid not null references app.organizations,
  -- Restrict: deleting an account must not silently free seats or orphan an organizer.
  user_id uuid not null references auth.users on delete restrict,
  primary key (org_id, user_id)
);
create index on app.organization_members (user_id);

create table app.events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references app.organizations,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (btrim(title) <> ''),
  description text not null default '',
  activity text not null check (btrim(activity) <> ''),
  -- one_time: one date. each_date: people pick dates. course: one sign-up covers every date.
  booking text not null check (booking in ('one_time', 'each_date', 'course')),
  venue text not null check (btrim(venue) <> ''),
  address text,
  city text,
  borough public.borough,
  latitude double precision,
  longitude double precision,
  timezone text not null default 'America/New_York',
  ages text,
  what_to_bring text,
  status text not null default 'draft' check (status in ('draft', 'published', 'cancelled')),
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  check ((latitude is null) = (longitude is null)),
  check (latitude between -90 and 90 and longitude between -180 and 180)
);
create index on app.events (org_id);

-- What a person signs up for, and where seats are counted.
create table app.offerings (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references app.events,
  capacity integer check (capacity >= 1) -- null: unlimited
);
create index on app.offerings (event_id);

create table app.meetings (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid not null references app.offerings,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  cancelled_at timestamptz,
  check (ends_at > starts_at),
  unique (offering_id, starts_at),
  unique (id, offering_id)
);
create index on app.meetings (starts_at) where cancelled_at is null;

-- One row per person attending. account_id is null for someone added at the door.
create table app.registrations (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid not null references app.offerings,
  account_id uuid references auth.users on delete restrict,
  attendee_name text not null check (btrim(attendee_name) <> ''),
  contact_email text,
  status text not null check (status in ('confirmed', 'waitlisted', 'cancelled')),
  -- Waitlist order.
  seq bigint generated always as identity,
  -- Anyone holding this can open the ticket, so it is only sent to its owner and to the door.
  ticket_code uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  check ((status = 'cancelled') = (cancelled_at is not null)),
  unique (id, offering_id)
);
create unique index one_active_registration on app.registrations
  (offering_id, account_id, lower(btrim(attendee_name))) where status <> 'cancelled';
create index on app.registrations (offering_id, status, seq);
create index on app.registrations (account_id);

-- The shared offering_id makes a check-in against another event's date impossible.
create table app.check_ins (
  registration_id uuid not null,
  meeting_id uuid not null,
  offering_id uuid not null,
  checked_in_at timestamptz not null default now(),
  primary key (registration_id, meeting_id),
  foreign key (registration_id, offering_id) references app.registrations (id, offering_id),
  foreign key (meeting_id, offering_id) references app.meetings (id, offering_id)
);

alter table app.organizations enable row level security;
alter table app.organization_members enable row level security;
alter table app.events enable row level security;
alter table app.offerings enable row level security;
alter table app.meetings enable row level security;
alter table app.registrations enable row level security;
alter table app.check_ins enable row level security;

revoke all on all tables in schema app from public, anon, authenticated, service_role;
revoke all on all sequences in schema app from public, anon, authenticated, service_role;

commit;
