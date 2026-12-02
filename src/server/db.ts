import "server-only";
import { PgClient } from "@effect/sql-pg";
import { type Effect, ManagedRuntime, Redacted } from "effect";
import type { SqlClient } from "effect/sql/SqlClient";

import { SUPABASE_CA } from "./supabase-ca";

// The server's one connection pool, on Supabase's transaction pooler. That pooler does not
// keep prepared statements between queries, so they are off.
const PgLive = PgClient.layer({
  url: Redacted.make(process.env.POSTGRES_URL ?? ""),
  ssl: { ca: SUPABASE_CA },
  prepare: false,
  maxConnections: 5,
  idleTimeout: "10 seconds",
});

const runtime = ManagedRuntime.make(PgLive);

export function runDb<A, E>(effect: Effect.Effect<A, E, SqlClient>): Promise<A> {
  return runtime.runPromise(effect);
}
