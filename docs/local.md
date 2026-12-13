# Try the app locally

Run [the two setup commands](../README.md#run-locally) and use fake data. Keep these services on a trusted
development machine. The local keys and passwords are shared defaults. Preview deployments use production data.

## Platform setup

Install Node.js 24 and pnpm 10 in the environment where you run the app. The repository supplies
the Supabase CLI. Docker needs to run Linux containers.

| Environment | Setup |
| --- | --- |
| Linux | Start Docker Engine or Docker Desktop. Verify your regular user can run `docker ps`. |
| WSL 2 | Use the Docker Desktop WSL 2 engine and enable your distro under **Settings → Resources → WSL Integration**. Clone into your Linux home directory and run everything in that distro with Linux Node and pnpm. See [Docker’s WSL guide](https://docs.docker.com/desktop/features/wsl/). |
| macOS | Start Docker Desktop for your Mac’s processor (Apple silicon or Intel). Use a matching native Node installation. |
| Windows | Start Docker Desktop in Linux container mode. Use Windows Node and pnpm in PowerShell or Command Prompt. You can run the project directly from Windows. |

Run these checks in the terminal you’ll use for development.

```sh
node --version
pnpm --version
docker info --format "{{.OSType}}"
```

Expect Node 24, pnpm 10 and `linux` on every platform. Then run `pnpm install` and `pnpm local`.
Keep separate checkouts for Windows and WSL so each installs its own native dependencies. Stop the
first stack before switching environments if both use the same Docker engine.

## A quick tour

Open [the app](http://localhost:3000) in a regular window and a private window to act as different people.
Each example account uses the password `local-pass`.

| Sign in as | Try this |
| --- | --- |
| `guest@example.org` | Open [My events](http://localhost:3000/tickets) and the ticket for Sam. |
| `host@example.org` | Open [Organize](http://localhost:3000/organize), choose Tai chi in the park and check Sam in from the first date’s roster. Try a walk-in on the other date. |
| `staff@example.org` | Open [Staff](http://localhost:3000/staff) to review reports, hide and restore an event, or suspend and reinstate a host. |

1. Find **Tai chi in the park** on the map or in the list. On first setup it meets tomorrow and three days from today in New York.
2. [Create an account](http://localhost:3000/sign-up) with a fake email and at least eight password characters. No email confirmation is needed. Join the waitlist for the first date and reserve the second.
3. As the host, raise capacity on the first date to two. Refresh My events in the attendee window and check that the waiting ticket is confirmed.
4. Report the event as the attendee. Review it as staff. Check the public page before and after hiding and restoring it.
5. As the host, create and publish a one-time event or a course, edit dates and try cancellation. Adding teammates is not available yet.

## Delete and recreate an account

Use a fresh address such as `remove-me@example.org`. Sign up, sign out, then open
[local Studio](http://127.0.0.1:34323) and choose **Authentication → Users**. Delete that user.
Check that signing in fails and signing up again works. Sign out first because an issued token
can remain valid until it expires. The app has no self-service delete action yet.

Organizer memberships, registrations (even cancelled ones), staff membership and staff decisions
block deletion. Use a reset to discard those histories together. Don't remove database constraints.

## Repeat or reset

- Press Ctrl+C to stop Next.js. Run `pnpm local:stop` to stop this project’s containers and keep the data.
- Run `pnpm local` again to apply new migrations and resume. Existing events keep their dates and edits.
- **To erase every account and event in this local project**, stop Next.js, leave Supabase running and run
  `pnpm local:reset`. This rebuilds the database and adds fresh examples. Close private windows or clear
  localhost cookies, then run `pnpm local`. Checkouts sharing the project ID share this database.
- With Supabase running, `pnpm local:check` creates a disposable account, signs in, deletes it, verifies
  sign-in fails, then runs `pnpm check` with the real PostgreSQL seat race enabled.

## External events

The example class needs no source downloads. To try the importer with live websites, run this once
while the local app is running. Results depend on upstream availability and current free listings.

```sh
pnpm local:ingest curated
```

If Next.js chose a different port, include it after the source, as in `pnpm local:ingest curated 3001`.

See [the source list](../README.md#data-and-deployment) for other slugs. Automated source tests use fixtures.

## Troubleshooting

- If Docker is unreachable, start the engine and check `docker ps`. In WSL enable Docker Desktop integration for your distro.
- If a port is busy, stop the conflicting local project first. Supabase uses ports 34321–34324. Use the Next.js URL printed in the terminal if port 3000 is busy.
- The first image download can take several minutes. Retry `pnpm local` after network interruptions.
- For background see [Supabase local development](https://supabase.com/docs/guides/local-development/cli/getting-started)
  and [deleting Auth users](https://supabase.com/docs/guides/auth/managing-user-data#deleting-users).
