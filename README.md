# Free fitness events in New York City

One place to find, join and organize free fitness events. Anyone can organize an event and anyone can RSVP.
Events found elsewhere (NYC Parks, Santa's Knights) appear beside them and link out to their source.

Stack: Next.js, shadcn/ui, Effect (server and data layer), Supabase (Postgres and Auth), Vercel. One app, pnpm.

## Run locally

Use the same commands on [Linux, WSL 2, macOS or Windows](docs/local.md#platform-setup).
Install Node.js 24, pnpm 10 (the repo pins 10.6.5) and start Docker with Linux containers.
Check that `docker ps` works in the same terminal. From a fresh clone run

```sh
pnpm install
pnpm local
```

Open [localhost:3000](http://localhost:3000). The first run downloads Supabase images, applies migrations
and adds example accounts and events. No Supabase login, Vercel access or environment file is needed.
The local command overrides the app's database, Auth and cron settings for that process only.
`pnpm dev` still uses your own settings, which may point at production.

[Try sign-up, deletion, tickets, check-in and moderation](docs/local.md) with the example accounts.
Run `pnpm local:check` in another terminal for the Auth lifecycle and full suite including concurrent bookings.
For everyday tests without Docker, run `pnpm check`.

## Where things are

- `src/server/events/`: the rules for events, seats, the waitlist, tickets and check-in. The only SQL, with `src/server/db.ts`. Every function checks who is asking.
- `src/server/auth.ts`: `currentAccount()`, the one place that says who is signed in (Supabase Auth behind it).
- `src/server/external-feed.ts` and `src/server/ingest/`: events found elsewhere.
- `src/lib/events/schema.ts`: input rules and the types the pages read.
- `supabase/migrations/`: the database. Organizer data lives in the private `app` schema, which the public API cannot reach.
- `src/app/globals.css`: the theme tokens (paper, brick red, gold, green; 2px radius).

How people sign up is called `booking`: `one_time`, `each_date` (people choose dates) or `course` (one sign-up covers
every date). Seats belong to an offering and are given out only while its row is locked.

## Data and deployment

Events found elsewhere arrive through `/api/cron/ingest?source=<slug>`, which needs `Authorization: Bearer $CRON_SECRET`
and writes with the service role key through the `ingest_listing` function. Vercel Cron (`vercel.json`) runs each source:

| Source (`slug`)     | What it reads                                         | Runs    | Free status it can give                                    |
| ------------------- | ----------------------------------------------------- | ------- | ---------------------------------------------------------- |
| `curated`           | Reviewed listings in `ingest/sources/curated.ts`      | daily   | From a quote re-checked on the live page each run          |
| `parks-events`      | NYC Parks fitness events via NYC Open Data            | daily   | From the event's own words, or the Shape Up NYC policy     |
| `nyc-aging-oac`     | NYC Aging older adult center activities (`fzy4-e84j`) | Mondays | Unverified; free membership does not prove free activities |
| `parks-rec-centers` | Parks recreation-center schedule pages                | Mondays | Never. Parks says martial arts may carry fees              |

A found event is shown only when its source says it is free, and the card shows those words.
Accounts are created without confirming the email address, because the project cannot send email yet.
See the [source strategy](docs/source-strategy.md) for evidence rules and `.env.example` for settings.
The [launch guide](docs/launch.md) covers deployment and moderation. The [checklist](docs/checklist.md)
tracks remaining work, including what families need before the pilot.

### Changing the database

Migrations only add; nothing edits an applied one. A new migration must work with the version of the app that is already
deployed, because rolling back a deployment does not roll back the database.

## Code quality

| Command             | What it does                                          |
| ------------------- | ----------------------------------------------------- |
| `pnpm lint`         | oxlint with types; warnings fail                      |
| `pnpm format`       | oxfmt, which also sorts imports and Tailwind classes  |
| `pnpm typecheck`    | `next typegen` then `tsc --noEmit`                    |
| `pnpm effect:check` | Effect language-service diagnostics                   |
| `pnpm test`         | Vitest                                                |
| `pnpm check`        | all of the above. CI runs them too, then `pnpm build` |

A pre-commit hook runs oxlint and oxfmt on staged files, and a pre-push hook runs the type-check and tests.
`src/components/ui` holds shadcn components and is skipped by lint and format. Some of them carry this project's design choices (for example the button and input defaults), so check the diff before regenerating one.
Lint also runs `@shadcn/lint` design-system rules, and `react/jsx-no-target-blank` for outbound links.
In VS Code, accept the prompt to use the workspace TypeScript so the Effect plugin loads.

The seat race needs real concurrent connections: set `TEST_POSTGRES_URL` to run it. CI does.

## Contributors

Based on the commits in this repository:

- **Qian Yun Zhang**: the original repository and demo, map, typography, timetable, event and RSVP pages, My events calendar, organizer screens and sign-in design.
- **edwardsutton2005**: merged the directory prototype into `main`.
- **jeetsh4h**: the directory prototype, ingestion, and the event platform.
