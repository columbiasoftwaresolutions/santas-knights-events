import { clock12 } from "@/lib/dates";

export function timeRange(startTime: string, endTime: string | null): string {
  const start = clock12(startTime);
  if (!endTime) return `${start.clock} ${start.meridiem}`;
  const end = clock12(endTime);
  return `${start.clock} ${start.meridiem} to ${end.clock} ${end.meridiem}`;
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
