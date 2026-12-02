import { Effect } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import { OrganizationName } from "@/lib/events/schema";

import type { Account } from "../auth";
import { Forbidden, Invalid } from "./errors";
import { decode, id } from "./queries";

export const createOrganization = Effect.fn("createOrganization")(function* (
  actor: Account,
  name: string,
) {
  const sql = yield* SqlClient;
  const validName = yield* decode(OrganizationName, name);
  return yield* sql.withTransaction(
    Effect.gen(function* () {
      const [org] = yield* sql<{ id: string }>`
      insert into app.organizations (name) values (${validName}) returning id
    `;
      yield* sql`insert into app.organization_members (org_id, user_id) values (${org!.id}, ${actor.id})`;
      return org!.id;
    }),
  );
});

export const myOrganizations = Effect.fn("myOrganizations")(function* (actor: Account) {
  const sql = yield* SqlClient;
  const organizations = yield* sql<{ id: string; name: string }>`
    select o.id, o.name from app.organizations o
    join app.organization_members m on m.org_id = o.id
    where m.user_id = ${actor.id} order by o.name, o.id
  `;
  return [...organizations];
});

export const requireMember = Effect.fn("requireMember")(function* (actor: Account, orgId: string) {
  const sql = yield* SqlClient;
  const [member] = yield* sql`
    select 1 from app.organization_members where org_id = ${orgId} and user_id = ${actor.id}
  `;
  if (!member) return yield* new Forbidden();
  return undefined;
});

export const listMembers = Effect.fn("listMembers")(function* (actor: Account, orgId: string) {
  const sql = yield* SqlClient;
  yield* id(orgId);
  yield* requireMember(actor, orgId);
  const members = yield* sql<{ userId: string; email: string | null }>`
    select u.id as "userId", u.email from auth.users u
    join app.organization_members m on m.user_id = u.id
    where m.org_id = ${orgId} order by u.email, u.id
  `;
  return [...members];
});

export const addMember = Effect.fn("addMember")(function* (
  actor: Account,
  orgId: string,
  email: string,
) {
  const sql = yield* SqlClient;
  yield* id(orgId);
  yield* requireMember(actor, orgId);
  const address = email.trim();
  const users = yield* sql<{ id: string }>`
    select id from auth.users where lower(email) = lower(${address}) limit 2
  `;
  if (users.length !== 1 || !address)
    return yield* new Invalid({ message: "Use the email of an existing account" });
  yield* sql`
    insert into app.organization_members (org_id, user_id) values (${orgId}, ${users[0]!.id})
    on conflict do nothing
  `;
  return undefined;
});
