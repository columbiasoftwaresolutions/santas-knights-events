import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";

import { PgliteClient } from "@effect/sql-pglite";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { Effect, ManagedRuntime } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import type { NewEvent } from "@/lib/events/schema";

import { createEvent, manageEvent, publishEvent } from "./manage";
import { createOrganization } from "./organizers";

export const roles = ["anon", "authenticated", "service_role"] as const;
export const bootstrap = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
`;

export async function migrations() {
  const dir = new URL("../../../supabase/migrations/", import.meta.url);
  const files = (await readdir(dir)).filter((file) => file.endsWith(".sql")).sort();
  return Promise.all(files.map((file) => readFile(new URL(file, dir), "utf8")));
}

export function testDatabase() {
  const db = new PGlite({ extensions: { pg_trgm } });
  const runtime = ManagedRuntime.make(PgliteClient.layer({ liveClient: db }));
  return {
    db,
    run: runtime.runPromise,
    async setup(this: void) {
      await db.exec(bootstrap);
      /* eslint-disable-next-line no-await-in-loop -- Migrations depend on preceding migrations. */
      for (const sql of await migrations()) await db.exec(sql);
    },
    async close(this: void) {
      await runtime.dispose();
      await db.close();
    },
  };
}

export const account = Effect.fn("testAccount")(function* (name: string) {
  const sql = yield* SqlClient;
  const actor = { id: randomUUID(), email: `${name}@example.org` };
  yield* sql`insert into auth.users (id, email) values (${actor.id}, ${actor.email})`;
  return actor;
});

export const staffAccount = Effect.fn("testStaffAccount")(function* () {
  const sql = yield* SqlClient;
  const actor = yield* account("staff");
  yield* sql`insert into app.staff (user_id) values (${actor.id})`;
  return actor;
});

export const date = (day: string) => ({ day, startTime: "09:00", endTime: "10:00" });
export const newEvent = (overrides: Partial<NewEvent> = {}): NewEvent => ({
  details: {
    title: "Park Practice",
    description: "",
    activity: "Tai chi",
    venue: "Riverside Park",
    address: null,
    city: "New York",
    borough: "Manhattan",
    ages: null,
    whatToBring: null,
  },
  booking: "one_time",
  capacity: 1,
  meetings: [date("2099-06-01")],
  ...overrides,
});

// An event whose host staff have already approved.
export const fixture = Effect.fn("eventFixture")(function* (input = newEvent(), publish = true) {
  const sql = yield* SqlClient;
  const owner = yield* account("owner");
  const orgId = yield* createOrganization(owner, "Park Club");
  yield* sql`update app.organizations set approved_at = now() where id = ${orgId}`;
  const { id, slug } = yield* createEvent(owner, orgId, input);
  if (publish) yield* publishEvent(owner, id);
  const event = yield* manageEvent(owner, id);
  const offering = event.offerings[0]!;
  return { owner, orgId, id, slug, event, offering, meetingId: offering.meetings[0]!.id };
});
