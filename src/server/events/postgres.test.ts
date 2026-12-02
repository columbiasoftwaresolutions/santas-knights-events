/* eslint-disable no-await-in-loop -- Migration setup must preserve dependency order. */
import { randomBytes } from "node:crypto";

import { PgClient } from "@effect/sql-pg";
import { Effect, ManagedRuntime, Redacted } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import { expect, it } from "vitest";

import { register } from "./registrations";
import { account, bootstrap, fixture, migrations, newEvent } from "./test-support";

const postgresUrl = process.env.TEST_POSTGRES_URL;
const runtime = (url: string) =>
  ManagedRuntime.make(
    PgClient.layer({ url: Redacted.make(url), maxConnections: 10, prepare: false }),
  );

// The Effect PostgreSQL client uses the extended protocol, which parses one statement at a time.
function statements(script: string) {
  const tokens = /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:[^"]|"")*"|(\$[\w]*\$)[\s\S]*?\1|;/g;
  const parts: string[] = [];
  let start = 0;
  for (const token of script.matchAll(tokens)) {
    if (token[0] !== ";") continue;
    parts.push(script.slice(start, token.index));
    start = token.index + 1;
  }
  return parts;
}

const applyScript = (script: string) =>
  Effect.flatMap(SqlClient, (sql) => sql.batch(statements(script).map((part) => sql.unsafe(part))));

it.skipIf(!postgresUrl)(
  "never confirms more people than there are seats when a crowd signs up at once",
  async () => {
    const suffix = randomBytes(8).toString("hex");
    const dbName = `event_race_${suffix}`;
    // Roles are cluster-wide. Use unique equivalents so the test can run on a shared local cluster.
    const roleNames = (sql: string) =>
      sql.replace(/\b(anon|authenticated|service_role)\b/g, (role) => `${role}_${suffix}`);
    const command = (source: string) =>
      Effect.flatMap(SqlClient, (sql) => sql.unsafe(source).unprepared);
    const admin = runtime(postgresUrl!);
    try {
      await admin.runPromise(command(`create database ${dbName} template template0`));
      try {
        const url = new URL(postgresUrl!);
        url.pathname = dbName;
        const db = runtime(url.toString());
        try {
          await db.runPromise(applyScript(roleNames(bootstrap)));
          for (const migration of await migrations()) {
            await db.runPromise(applyScript(roleNames(migration)));
          }

          const { offering } = await db.runPromise(fixture(newEvent({ capacity: 3 })));
          const crowd = await Promise.all(
            Array.from({ length: 30 }, (_, n) => db.runPromise(account(`person-${n}`))),
          );
          const tickets = await Promise.all(
            crowd.map((person) => db.runPromise(register(person, [offering.id], ["Guest"]))),
          );
          const statuses = tickets.flat().map((ticket) => ticket.status);
          expect(statuses.filter((status) => status === "confirmed")).toHaveLength(3);
          expect(statuses.filter((status) => status === "waitlisted")).toHaveLength(27);
        } finally {
          await db.dispose();
        }
      } finally {
        try {
          await admin.runPromise(command(`drop database ${dbName} with (force)`));
        } finally {
          await admin.runPromise(
            command(roleNames("drop role if exists anon, authenticated, service_role")),
          );
        }
      }
    } finally {
      await admin.dispose();
    }
  },
  30_000,
);
