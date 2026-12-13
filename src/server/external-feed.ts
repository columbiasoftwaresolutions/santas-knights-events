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
  discipline: string | null;
  neighborhood: string | null;
  eligibility: string | null;
  registrationNotes: string | null;
  registrationRequired: boolean;
  url: string;
  registrationUrl: string | null;
  // The source's own words for why this is free, and the page they are on.
  quote: string;
  quoteUrl: string;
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
    const sessions = yield* listings.free();
    const dated: DatedExternalEvent[] = [];
    const undated: UndatedExternalEvent[] = [];
    for (const session of sessions) {
      // The schema already refuses a free listing without evidence.
      if (!session.evidence) continue;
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
        discipline: session.discipline,
        neighborhood: session.neighborhood,
        eligibility: session.eligibility,
        registrationNotes: session.registrationNotes,
        registrationRequired: session.costStatus === "free_with_registration",
        url: session.sourceUrl,
        registrationUrl: session.registrationUrl,
        quote: session.evidence.quote,
        quoteUrl: session.evidence.url,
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
  }).pipe(Effect.provide(repo));
});
