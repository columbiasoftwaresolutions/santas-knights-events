import { Array as Arr, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import { PersonName, type Ticket } from "@/lib/events/schema";

import type { Account } from "../auth";
import { Closed, Forbidden, Invalid, NotFound } from "./errors";
import {
  cancelActive,
  decode,
  eventLocks,
  id,
  offeringLocks,
  offeringState,
  promote,
  tickets,
} from "./queries";

const Names = Schema.NonEmptyArray(PersonName);

export const register = Effect.fn("register")(function* (
  actor: Account,
  offeringIds: readonly string[],
  names: readonly string[],
) {
  const sql = yield* SqlClient;
  const ids = [...new Set(offeringIds.map((value) => value.toLowerCase()))];
  if (ids.length === 0) return yield* new Invalid({ message: "Select at least one offering" });
  yield* Effect.forEach(ids, id, { discard: true });
  const validNames = yield* decode(Names, names);
  return yield* sql.withTransaction(
    Effect.gen(function* () {
      const events = yield* eventLocks(
        actor,
        sql`e.id in (
      select event_id from app.offerings where id = any(${ids}::uuid[])
    )`,
        false,
      );
      if (events.some((event) => event.status === "draft" && !event.member))
        return yield* new NotFound();

      const offerings = yield* offeringLocks(sql`o.id = any(${ids}::uuid[])`);
      if (offerings.length !== ids.length) return yield* new NotFound();

      const registrationIds: string[] = [];
      for (const offering of offerings) {
        const matches = yield* sql<{ name: string; id: string | null }>`
        select requested.name, r.id from (
          select distinct on (lower(name)) name, position
          from unnest(${validNames}::text[]) with ordinality as input(name, position)
          order by lower(name), position
        ) requested
        left join app.registrations r on r.offering_id = ${offering.id}
          and r.account_id = ${actor.id} and r.status <> 'cancelled'
          and lower(btrim(r.attendee_name)) = lower(requested.name)
        order by requested.position
      `;
        const addedNames = matches.filter((match) => match.id === null).map((match) => match.name);
        registrationIds.push(...matches.flatMap((match) => (match.id === null ? [] : [match.id])));
        if (!Arr.isArrayNonEmpty(addedNames)) continue;

        yield* promote(offering.id);
        const state = yield* offeringState(offering.id);
        if (!state.open) return yield* new Closed();
        const [active] = yield* sql<{ count: number }>`
        select count(*)::int as count from app.registrations
        where offering_id = ${offering.id} and account_id = ${actor.id} and status <> 'cancelled'
      `;
        if (active!.count + addedNames.length > 6) {
          return yield* new Invalid({
            message: "An account can have up to six attendees per offering",
          });
        }

        const seats = state.waitlisted > 0 ? 0 : (offering.capacity ?? Infinity) - state.confirmed;
        const inserted = yield* sql<{ id: string }>`
        insert into app.registrations ${sql.insert(
          Arr.map(addedNames, (name, index) => ({
            offering_id: offering.id,
            account_id: actor.id,
            attendee_name: name,
            contact_email: actor.email,
            status: index < seats ? "confirmed" : "waitlisted",
          })),
        )} returning id
      `;
        registrationIds.push(...inserted.map((row) => row.id));
      }
      return yield* tickets(sql`r.id = any(${registrationIds}::uuid[])`);
    }),
  );
});

export const cancelRegistration = Effect.fn("cancelRegistration")(function* (
  actor: Account,
  registrationId: string,
) {
  const sql = yield* SqlClient;
  yield* id(registrationId);
  yield* sql.withTransaction(
    Effect.gen(function* () {
      const [locked] = yield* eventLocks(
        actor,
        sql`e.id = (
      select o.event_id from app.offerings o join app.registrations r on r.offering_id = o.id
      where r.id = ${registrationId}
    )`,
        false,
      );
      const event = locked ?? (yield* new NotFound());
      const [registration] = yield* sql<{ offering_id: string; owner: boolean | null }>`
      select offering_id, account_id = ${actor.id} as owner from app.registrations where id = ${registrationId}
    `;
      if (!event.member && !registration!.owner) return yield* new Forbidden();
      const { offering_id: offeringId } = registration!;
      yield* offeringLocks(sql`o.id = ${offeringId}`);
      const [current] = yield* sql<{ status: Ticket["status"] }>`
      select status from app.registrations where id = ${registrationId}
    `;
      if (current!.status === "cancelled") return undefined;
      const state = yield* offeringState(offeringId);
      if (!event.member && !state.future) return yield* new Closed();
      yield* cancelActive(sql`id = ${registrationId}`);
      if (current!.status === "confirmed") yield* promote(offeringId);
      return undefined;
    }),
  );
});

export const myTickets = Effect.fn("myTickets")(function* (actor: Account) {
  const sql = yield* SqlClient;
  return yield* tickets(sql`r.account_id = ${actor.id}`);
});

export const ticketByCode = Effect.fn("ticketByCode")(function* (code: string) {
  const sql = yield* SqlClient;
  yield* id(code);
  const [ticket] = yield* tickets(sql`r.ticket_code = ${code}`);
  if (!ticket) return yield* new NotFound();
  return ticket;
});
