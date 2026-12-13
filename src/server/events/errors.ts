import { Data } from "effect";

export class Forbidden extends Data.TaggedError("Forbidden") {}
export class NotFound extends Data.TaggedError("NotFound") {}
export class Closed extends Data.TaggedError("Closed") {}
export class Invalid extends Data.TaggedError("Invalid")<{ readonly message: string }> {}
