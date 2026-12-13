import { PgClient } from "@effect/sql-pg";
import { Effect, Redacted } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import { addDays, nyToday } from "@/lib/dates";

import type { Account } from "../auth";
import { createEvent, manageEvent, publishEvent, setLocation } from "./manage";
import { createOrganization, myOrganizations } from "./organizers";
import { register } from "./registrations";

// Called only by the local CLI with accounts signed in through local Auth.
const seedLocal = Effect.fn("seedLocal")(function* (host: Account, guest: Account, staff: Account) {
  const sql = yield* SqlClient;
  yield* sql.withTransaction(
    Effect.gen(function* () {
      yield* sql`insert into app.staff (user_id) values (${staff.id}) on conflict do nothing`;
      if ((yield* myOrganizations(host)).length) return;

      const org = yield* createOrganization(host, "Riverside Club");
      const today = nyToday();
      const meeting = (n: number) => ({
        day: addDays(today, n),
        startTime: "09:00",
        endTime: "10:00",
      });
      const place = {
        address: "West 96th Street",
        city: "New York",
        borough: "Manhattan",
      } as const;
      const { id } = yield* createEvent(host, org, {
        details: {
          title: "Tai chi in the park",
          description: "A beginner class by the river.",
          activity: "Tai chi",
          venue: "Riverside Park",
          ...place,
          ages: null,
          whatToBring: null,
        },
        booking: "each_date",
        capacity: 1,
        meetings: [meeting(1), meeting(3)],
      });
      yield* setLocation(host, id, place, { latitude: 40.795, longitude: -73.977 });
      yield* publishEvent(host, id);
      const event = yield* manageEvent(host, id);
      yield* register(guest, [event.offerings[0]!.id], ["Sam"]);
    }),
  );
});

export function populateLocal(db: string, host: Account, guest: Account, staff: Account) {
  if (new URL(db).host !== "127.0.0.1:34322") throw new Error("Expected local Postgres");
  return Effect.runPromise(
    seedLocal(host, guest, staff).pipe(Effect.provide(PgClient.layer({ url: Redacted.make(db) }))),
  );
}
