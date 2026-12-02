import { Context, Effect, Layer, Schema } from "effect";

import { nyToday } from "@/lib/dates";
import { isFreeStatus, Listing } from "@/lib/listings/schema";

import { LISTING_SELECT, projectListings, type ListingRow } from "./listing-rows";
import { dbCall, Supabase } from "./supabase";

// Listings found by ingestion. Native events are in src/server/events.

export class ListingRepoError extends Schema.TaggedError<ListingRepoError>()("ListingRepoError", {
  cause: Schema.Defect(),
}) {}

export class ListingRepo extends Context.Service<
  ListingRepo,
  {
    // Every session whose free cost is backed by evidence.
    free(): Effect.Effect<ReadonlyArray<Listing>, ListingRepoError>;
  }
>()("sk/server/ListingRepo") {
  // Active listings read with the public key, so RLS applies.
  static readonly supabase = Layer.effect(
    ListingRepo,
    Effect.gen(function* () {
      const { client } = yield* Supabase;
      const decodeOne = Schema.decodeUnknownEffect(Listing);

      const loadAll = Effect.fn("ListingRepo.supabase.load")(function* () {
        const data = yield* dbCall<unknown>("read listings", () =>
          client
            .from("listings")
            .select(LISTING_SELECT)
            .eq("status", "active")
            // Most recently seen first: the API returns at most 1,000 rows, and past events
            // are the ones no longer seen.
            .order("last_seen_at", { ascending: false })
            .limit(1000),
        ).pipe(Effect.mapError((cause) => new ListingRepoError({ cause })));
        // The select string is built at runtime, so supabase-js cannot type it. The rows
        // are checked field by field when each session is decoded below.
        const sessions = projectListings((data ?? []) as ListingRow[], nyToday());
        // One malformed row must not blank the directory. It is logged and skipped.
        const decoded = yield* Effect.forEach(sessions, (s) =>
          decodeOne(s).pipe(
            Effect.map((l): Listing | null => l),
            Effect.catch((error) =>
              Effect.sync(() => {
                // oxlint-disable-next-line no-console -- the only record of a skipped listing
                console.error("Skipped a listing that failed validation", String(error));
                return null;
              }),
            ),
          ),
        );
        return decoded.filter((l): l is Listing => l !== null);
      });

      return ListingRepo.of({
        free: Effect.fn("ListingRepo.free")(function* () {
          return (yield* loadAll()).filter((l) => isFreeStatus(l.costStatus));
        }),
      });
    }),
  );
}
