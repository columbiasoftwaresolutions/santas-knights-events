# Launch

How the site goes live, and what is still missing. Vercel project `santas-knights-events`, Supabase
project `santas-knights-db`. Preview deployments use the production database.

## Deploy

Migrations only add, so they go first: the app already deployed keeps working with the new schema,
but the new app fails without it.

1. `pnpm check && pnpm build`
2. `pnpm supabase db push --linked --dry-run`, read the list, then run it without `--dry-run`
3. `pnpm vercel deploy --prod`, or merge to `main`
4. Open `/`, one event, `/organize` and `/staff`

To undo a release, run `pnpm vercel rollback`. Leave the migration in place.

## Add a staff member

Staff moderate events and hosts at `/staff`. They need an account first. Check with the person that the account
is theirs, because emails are not verified, then run this once in the Supabase SQL editor:

```sql
insert into app.staff (user_id) select id from auth.users where email = 'person@example.org';
```

To remove someone: `delete from app.staff where user_id = '…'`.
Their past decisions stay in `app.staff_decisions`.

## Review reports

New hosts publish immediately. Signed-in visitors can report an event from its public page.
Check `/staff` for flagged events. Reporting leaves the page and sign-ups live. Signed-out
visitors can also email Santa's Knights directly. Email does not enter the queue.

- Dismiss reports to leave the event unchanged.
- Hide a page to pause sign-ups and check-in while keeping reservations. Restore it to resume.
- Cancel an event to cancel all dates, tickets and waitlist places permanently. A visible page
  keeps a cancellation notice. A hidden page stays offline.
- Suspend a host to take all of that host's events offline.

Only staff can read reports in the app. Decisions are logged. Contact families separately
when needed, since the app sends no notifications.

## Before inviting families

- **Email.** There is no password reset, no email confirmation, and no notice when a class is
  cancelled. Needs an email provider and a domain to send from.
- **Backups.** The Supabase plan in use keeps none (`supabase backups list` is empty).
- **Children's data.** Sign-up stores a child's name under an adult's account. Santa's Knights has
  to decide on guardian consent, what a privacy page says and how long names are kept.
- **Sign-in limits.** Sign-ins go through the server, so Supabase may count many families as one
  address. Check the Auth rate limits before a busy class.
