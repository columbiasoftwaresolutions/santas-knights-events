import { Effect, Layer } from "effect";

import type { Activity } from "@/lib/events/schema";
import type { Borough } from "@/lib/listings/schema";

import { activityForDiscipline } from "./ingest/taxonomy";
import { ListingRepo } from "./listing-repo";
import { Supabase, type ConfigError } from "./supabase";

const publicListings = ListingRepo.supabase.pipe(Layer.provide(Supabase.reader));

interface ExternalEventDetails {
  key: string;
  title: string;
  organizer: string;
  activity: Activity;
  venue: string | null;
  borough: Borough | null;
  city: string;
  latitude: number | null;
  longitude: number | null;
  ages: string | null;
  url: string;
  registrationUrl: string | null;
}

type DatedExternalEvent = ExternalEventDetails & {
  day: string;
  startTime: string;
  endTime: string | null;
};

type UndatedExternalEvent = ExternalEventDetails & {
  day: null;
  startTime: null;
  endTime: null;
  scheduleText: string | null;
};

export type ExternalEvent = DatedExternalEvent | UndatedExternalEvent;

export const externalUpcoming = Effect.fn("externalUpcoming")(function* (
  repo: Layer.Layer<ListingRepo, ConfigError> = publicListings,
) {
  return yield* Effect.gen(function* () {
    const listings = yield* ListingRepo;
    // The repository projects the New York week and validates matching evidence.
    const sessions = yield* listings.search({});
    const dated: DatedExternalEvent[] = [];
    const undated: UndatedExternalEvent[] = [];
    for (const session of sessions) {
      if (session.isSample) continue;
      const details = {
        key: session.sessionId,
        title: session.title,
        organizer: session.sourceName,
        activity: activityForDiscipline(session.discipline),
        venue: session.venue,
        borough: session.borough,
        city: "New York City",
        latitude: session.latitude,
        longitude: session.longitude,
        ages: session.ages,
        url: session.sourceUrl,
        registrationUrl: session.registrationUrl,
      };
      if (session.day === null) {
        undated.push({
          ...details,
          day: null,
          startTime: null,
          endTime: null,
          scheduleText: session.scheduleText ?? null,
        });
      } else if (session.startTime !== null) {
        dated.push({
          ...details,
          day: session.day,
          startTime: session.startTime,
          endTime: session.endTime,
        });
      }
    }
    return { dated, undated };
  }).pipe(
    Effect.provide(repo),
    Effect.catchCause((cause) =>
      Effect.logError("Could not read external upcoming sessions", cause).pipe(
        Effect.as({ dated: [], undated: [] }),
      ),
    ),
  );
});
