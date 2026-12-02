import { longDay } from "@/lib/dates";
import { timeRange } from "@/lib/events/display";
import type { Ticket } from "@/lib/events/schema";

export function TicketStatus({ ticket }: { ticket: Ticket }) {
  if (ticket.status === "cancelled" || ticket.event.status === "cancelled") return "Cancelled";
  if (ticket.status === "confirmed") return "Confirmed";
  return `Waitlisted · Position ${ticket.waitlistPosition}`;
}

export function TicketDetails({ ticket }: { ticket: Ticket }) {
  return (
    <div className="space-y-1">
      <p>
        {ticket.event.venue}
        {ticket.event.address && `, ${ticket.event.address}`}
      </p>
      <ul>
        {ticket.meetings.map((meeting) => (
          <li key={meeting.id}>
            {longDay(meeting.day)} · {timeRange(meeting.startTime, meeting.endTime)}
            {meeting.cancelled && " · Cancelled"}
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">{ticket.event.timezone.replaceAll("_", " ")}</p>
    </div>
  );
}
