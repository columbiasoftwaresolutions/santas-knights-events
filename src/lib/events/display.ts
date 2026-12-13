import { clock12 } from "@/lib/dates";

// A no-break space. A time is one fact, so a line may break before it but never inside it:
// no "7:30" at the end of one line and "pm" at the start of the next.
const NBSP = "\u00a0";

// "6:30 pm to 7:30 pm", or "6:30 pm" when no end is known. Reads the same as with plain spaces.
export function timeRange(startTime: string, endTime: string | null): string {
  const start = clock12(startTime);
  const from = `${start.clock}${NBSP}${start.meridiem}`;
  if (!endTime) return from;
  const end = clock12(endTime);
  return `${from}${NBSP}to${NBSP}${end.clock}${NBSP}${end.meridiem}`;
}

export function availability({
  capacity,
  confirmed,
  open,
}: {
  capacity: number | null;
  confirmed: number;
  open: boolean;
}): string {
  if (!open) return "RSVP closed";
  if (capacity === null) return "Spots available";
  const left = capacity - confirmed;
  if (left <= 0) return "Full: join the waitlist";
  return left === 1 ? "1 spot left" : `${left} spots left`;
}

// Says which clock the times use, in words a visitor reads.
export function timesAre(timezone: string): string {
  const zone = timezone === "America/New_York" ? "New York time" : timezone.replaceAll("_", " ");
  return `All times are ${zone}.`;
}
