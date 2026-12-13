import { Effect, Layer } from "effect";
import { expect, it } from "vitest";

import { makeListing } from "@/lib/listings/test-support";

import { externalUpcoming } from "./external-feed";
import { ListingRepo, ListingRepoError } from "./listing-repo";

it("lets the directory distinguish a failed read from an empty week", async () => {
  const failed = Effect.fail(new ListingRepoError({ cause: "read unavailable" }));
  const repo = Layer.succeed(ListingRepo, { free: () => failed });
  await expect(Effect.runPromise(externalUpcoming(repo))).rejects.toBeDefined();
});

it("keeps a free program's schedule text without assigning it a date", async () => {
  const scheduleText = "Contact the organizer for the next class.";
  const programs = [
    makeListing(),
    makeListing({
      day: null,
      startTime: null,
      endTime: null,
      scheduleText,
      eligibility: "Veterans only",
      registrationNotes: "Bring ID",
    }),
  ];
  const repo = Layer.succeed(ListingRepo, { free: () => Effect.succeed(programs) });
  const { dated, undated } = await Effect.runPromise(externalUpcoming(repo));
  expect(dated).toHaveLength(1);
  expect(undated).toMatchObject([
    {
      day: null,
      startTime: null,
      endTime: null,
      scheduleText,
      eligibility: "Veterans only",
      registrationNotes: "Bring ID",
    },
  ]);
});
