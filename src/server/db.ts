import "server-only";
import { PgClient } from "@effect/sql-pg";
import { Effect, ManagedRuntime, Redacted } from "effect";
import type { SqlClient } from "effect/sql/SqlClient";
import type { SqlError } from "effect/sql/SqlError";
import { notFound } from "next/navigation";

import type { Closed, Forbidden, Invalid, NotFound } from "./events/errors";
import { SUPABASE_CA } from "./supabase-ca";

// The server's one connection pool, on Supabase's transaction pooler. That pooler does not
// keep prepared statements between queries, so they are off.
const url = process.env.POSTGRES_URL ?? "";
const local = process.env.NODE_ENV === "development" && URL.parse(url)?.hostname === "127.0.0.1";
const PgLive = PgClient.layer({
  url: Redacted.make(url),
  ssl: local ? false : { ca: SUPABASE_CA },
  prepare: false,
  maxConnections: 5,
  idleTimeout: "10 seconds",
});

const runtime = ManagedRuntime.make(PgLive);

type Refusal = Closed | Forbidden | Invalid | NotFound;
type Query<A> = Effect.Effect<A, Refusal | SqlError, SqlClient>;

const MESSAGE = {
  Closed: "This is closed, so nothing was changed.",
  Forbidden: "You do not have access to this.",
  NotFound: "This no longer exists.",
} as const;

// For pages. What a visitor may not see looks the same as what does not exist.
export async function load<A>(query: Query<A>): Promise<A> {
  const result = await runtime.runPromise(Effect.result(query));
  if (result._tag === "Success") return result.success;
  const error = result.failure;
  if (error._tag === "NotFound" || error._tag === "Forbidden") notFound();
  throw error;
}

export type ActionResult<A> = { ok: true; value: A } | { ok: false; message: string };

// For actions. A refusal comes back as a sentence to show; a database failure throws.
export async function attempt<A>(query: Query<A>): Promise<ActionResult<A>> {
  const result = await runtime.runPromise(Effect.result(query));
  if (result._tag === "Success") return { ok: true, value: result.success };
  const error = result.failure;
  if (error._tag === "SqlError") throw error;
  return { ok: false, message: error._tag === "Invalid" ? error.message : MESSAGE[error._tag] };
}
