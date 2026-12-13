import type { Ticket } from "./schema";

// Month grids for the dates a visitor has signed up for. Pure, so it is tested without a page.

export interface CalendarEntry {
  slug: string;
  title: string;
  startTime: string;
  waitlisted: boolean;
}

export interface CalendarMonth {
  // YYYY-MM
  key: string;
  label: string;
  // Weeks start on Sunday. Null pads the days outside the month.
  weeks: (string | null)[][];
  entries: Record<string, CalendarEntry[]>;
}

const monthLabel = (key: string) =>
  new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${key}-01T12:00:00Z`),
  );

function weeksOf(key: string): (string | null)[][] {
  const first = new Date(`${key}-01T12:00:00Z`);
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth();
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: first.getUTCDay() }, () => null);
  for (let d = 1; d <= length; d++) cells.push(`${key}-${String(d).padStart(2, "0")}`);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

// Every month from `today`'s month to the last month with a live date. Cancelled sign-ups,
// cancelled events and cancelled dates are left off. Each person signed up has a ticket, so a
// family's tickets for one date share an entry, confirmed when any of them is.
export function registeredCalendar(tickets: ReadonlyArray<Ticket>, today: string): CalendarMonth[] {
  const entries: Record<string, CalendarEntry[]> = {};
  for (const ticket of tickets) {
    if (ticket.event.hidden || ticket.status === "cancelled" || ticket.event.status === "cancelled")
      continue;
    for (const meeting of ticket.meetings) {
      if (meeting.cancelled) continue;
      const waitlisted = ticket.status === "waitlisted";
      const list = (entries[meeting.day] ??= []);
      const same = list.find(
        (entry) => entry.slug === ticket.event.slug && entry.startTime === meeting.startTime,
      );
      if (same) {
        same.waitlisted &&= waitlisted;
        continue;
      }
      list.push({
        slug: ticket.event.slug,
        title: ticket.event.title,
        startTime: meeting.startTime,
        waitlisted,
      });
    }
  }
  for (const list of Object.values(entries)) {
    list.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  const first = today.slice(0, 7);
  const last = Object.keys(entries)
    .map((day) => day.slice(0, 7))
    .reduce((a, b) => (b > a ? b : a), first);

  const months: CalendarMonth[] = [];
  for (let key = first; key <= last;) {
    months.push({ key, label: monthLabel(key), weeks: weeksOf(key), entries });
    const next = new Date(`${key}-01T12:00:00Z`);
    next.setUTCMonth(next.getUTCMonth() + 1);
    key = next.toISOString().slice(0, 7);
  }
  return months;
}
