-- Santa's Knights staff check a host before the public sees that host's events.
--
-- Adds only, so the app version already deployed keeps working: it never reads these columns.
begin;

-- People who review hosts. Rows are added by hand, by account id: emails are not verified yet, so
-- an address alone must never grant this.
create table app.staff (
  user_id uuid primary key references auth.users on delete restrict,
  added_at timestamptz not null default now()
);

-- Null: waiting for a first decision, and nothing of this host is public.
alter table app.organizations add column approved_at timestamptz;
-- The hosts from before this rule were added by the project team.
update app.organizations set approved_at = now();

-- Who decided what, and why. Rows are only ever added.
create table app.staff_decisions (
  id bigint generated always as identity primary key,
  org_id uuid not null references app.organizations,
  -- Set when the decision is about one event and not the whole host.
  event_id uuid references app.events,
  staff_id uuid not null references auth.users on delete restrict,
  decision text not null check (decision in ('approved', 'suspended', 'hidden', 'restored')),
  note text,
  created_at timestamptz not null default now(),
  check ((event_id is not null) = (decision in ('hidden', 'restored')))
);
create index on app.staff_decisions (org_id, id);

alter table app.staff enable row level security;
alter table app.staff_decisions enable row level security;
revoke all on app.staff, app.staff_decisions from public, anon, authenticated, service_role;
revoke all on all sequences in schema app from public, anon, authenticated, service_role;

commit;
