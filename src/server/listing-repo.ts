import { Context, Effect, Layer, Schema } from "effect";

import { nyToday } from "@/lib/dates";
import { COST_STATUSES, isFreeStatus, Listing } from "@/lib/listings/schema";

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
        const today = nyToday();
        const sessions: unknown[] = [];
        // A stable id cursor keeps refreshed listings from moving between pages. Count the
        // remaining rows so even an API cap smaller than our request won't truncate the feed.
        let after: string | undefined;
        while (true) {
          const page = yield* dbCall("read listings", async () => {
            const query = client
              .from("listings")
              .select(LISTING_SELECT, { count: "exact" })
              .eq("status", "active")
              .in("cost_status", COST_STATUSES.filter(isFreeStatus))
              .order("id")
              .limit(500);
            const { data, count, error } = await (after ? query.gt("id", after) : query);
            // The dynamic select cannot be inferred. Validate each projected session below.
            const rows = (data ?? []) as unknown as ListingRow[];
            return { data: { rows, count }, error };
          }).pipe(Effect.mapError((cause) => new ListingRepoError({ cause })));
          if (!page || !page.rows.length) break;
          for (const session of projectListings(page.rows, today)) sessions.push(session);
          if (page.count !== null && page.rows.length >= page.count) break;
          const last = page.rows.at(-1)!.id;
          if (!last || (after && last <= after)) {
            return yield* new ListingRepoError({ cause: "Listing cursor did not advance" });
          }
          after = last;
        }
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
