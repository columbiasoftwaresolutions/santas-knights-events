-- Hosts can publish immediately. Staff intervene when needed.
begin;

-- Moderators. Rows are added by hand, by account id: emails are not verified yet, so
-- an address alone must never grant this.
create table app.staff (
  user_id uuid primary key references auth.users on delete restrict,
  added_at timestamptz not null default now()
);

-- Who decided what, and why. Rows are only ever added.
create table app.staff_decisions (
  id bigint generated always as identity primary key,
  org_id uuid not null references app.organizations,
  -- Set when the decision is about one event and not the whole host.
  event_id uuid references app.events,
  staff_id uuid not null references auth.users on delete restrict,
  decision text not null check (decision in ('reinstated', 'suspended', 'hidden', 'restored', 'dismissed', 'cancelled')),
  note text,
  created_at timestamptz not null default now(),
  check ((event_id is not null) = (decision in ('hidden', 'restored', 'dismissed', 'cancelled')))
);
create index on app.staff_decisions (org_id, id);

create table app.event_reports (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references app.events,
  reporter_id uuid not null references auth.users on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  created_at timestamptz not null default now(),
  decision_id bigint references app.staff_decisions
);
-- One outstanding report per visitor per event. A fresh concern can be raised after review.
create unique index on app.event_reports (event_id, reporter_id) where decision_id is null;

alter table app.event_reports enable row level security;
alter table app.staff enable row level security;
alter table app.staff_decisions enable row level security;
revoke all on app.event_reports, app.staff, app.staff_decisions from public, anon, authenticated, service_role;
revoke all on all sequences in schema app from public, anon, authenticated, service_role;

commit;
