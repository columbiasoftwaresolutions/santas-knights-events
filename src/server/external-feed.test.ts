import { Effect, Layer, Logger } from "effect";
import { expect, it, vi } from "vitest";

import { buildDirectory } from "@/lib/listings/directory";
import { makeListing } from "@/lib/listings/test-support";

import { externalUpcoming } from "./external-feed";
import { ListingRepo, ListingRepoError } from "./listing-repo";

it("logs a read failure and returns an empty external feed", async () => {
  const failed = Effect.fail(new ListingRepoError({ cause: "read unavailable" }));
  const repo = Layer.succeed(ListingRepo, {
    search: () => failed,
    directory: () => failed,
  });
  const log = vi.fn();
  const sessions = await Effect.runPromise(
    externalUpcoming(repo).pipe(Effect.provide(Logger.layer([Logger.make(log)]))),
  );
  expect(sessions).toEqual({ dated: [], undated: [] });
  expect(log).toHaveBeenCalledWith(expect.objectContaining({ logLevel: "Error" }));
});

it("keeps a free program's schedule text without assigning it a date", async () => {
  const scheduleText = "Contact the organizer for the next class.";
  const programs = [
    makeListing(),
    makeListing({ day: null, startTime: null, endTime: null, scheduleText }),
  ];
  const repo = Layer.succeed(ListingRepo, {
    search: () => Effect.succeed(programs),
    directory: (filters) => Effect.succeed(buildDirectory(programs, filters)),
  });
  const { dated, undated } = await Effect.runPromise(externalUpcoming(repo));
  expect(dated).toHaveLength(1);
  expect(undated).toMatchObject([{ day: null, startTime: null, endTime: null, scheduleText }]);
});
