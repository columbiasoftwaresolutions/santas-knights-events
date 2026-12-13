import { longDay } from "@/lib/dates";
import { timeRange, timesAre } from "@/lib/events/display";
import type { Ticket } from "@/lib/events/schema";

const cancelled = (ticket: Ticket) =>
  ticket.status === "cancelled" || ticket.event.status === "cancelled";

export function TicketStatus({ ticket }: { ticket: Ticket }) {
  if (cancelled(ticket)) return "Cancelled";
  if (ticket.event.hidden) return "On hold";
  if (ticket.status === "confirmed") return "Confirmed";
  return `Waitlisted · Position ${ticket.waitlistPosition}`;
}

// The status as a caption someone can pick out of a list: green when confirmed, the cancel colour
// when cancelled, ink when waitlisted. `quiet` is for a date that has passed.
export function StatusLabel({ ticket, quiet = false }: { ticket: Ticket; quiet?: boolean }) {
  const tone =
    cancelled(ticket) || ticket.event.hidden
      ? "text-destructive"
      : quiet
        ? "text-muted-foreground"
        : ticket.status === "confirmed"
          ? "text-green"
          : "text-foreground";
  return (
    <span className={`type-label ${tone}`}>
      <TicketStatus ticket={ticket} />
    </span>
  );
}

// The dates of a ticket, one to a line: the day, then its time. A line breaks between the two,
// never inside the time.
export function TicketDates({ ticket }: { ticket: Ticket }) {
  return (
    <ul className="space-y-1">
      {ticket.meetings.map((meeting) => (
        <li
          key={meeting.id}
          className={
            meeting.cancelled
              ? "flex flex-wrap gap-x-2 text-muted-foreground"
              : "flex flex-wrap gap-x-2"
          }
        >
          <span className="font-semibold">{longDay(meeting.day)}</span>
          <span>{timeRange(meeting.startTime, meeting.endTime)}</span>
          {meeting.cancelled && <span>Cancelled</span>}
        </li>
      ))}
    </ul>
  );
}

// When and where, for a ticket in a list. `zone` adds the line that says which clock the times
// use; a list whose tickets all share one clock says it once instead.
export function TicketDetails({ ticket, zone = true }: { ticket: Ticket; zone?: boolean }) {
  return (
    <div className="space-y-1 text-sm sm:text-base">
      <TicketDates ticket={ticket} />
      {!ticket.event.hidden && (
        <p>
          {ticket.event.venue}
          {ticket.event.address && `, ${ticket.event.address}`}
        </p>
      )}
      {zone && <p className="text-sm text-muted-foreground">{timesAre(ticket.event.timezone)}</p>}
    </div>
  );
}
