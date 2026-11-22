import { MapPinIcon, UsersIcon } from "lucide-react";

import { clock12, shortDate } from "@/lib/dates";
import { listingLinks } from "@/lib/listings/links";
import { cardAnchor } from "@/lib/listings/map";
import type { Listing } from "@/lib/listings/schema";

import { CostMark } from "./cost-mark";
import { OutboundLink } from "./outbound-link";
import { buttonVariants } from "./ui/button";

function timeRange(l: Listing): string | null {
  if (!l.startTime) return null;
  const start = clock12(l.startTime);
  if (!l.endTime) return `${start.clock} ${start.meridiem}`;
  const end = clock12(l.endTime);
  return `${start.clock} ${start.meridiem} to ${end.clock} ${end.meridiem}`;
}

// One session on the timeline. The quote that backs the cost stays on the card;
// the longer practical details sit behind a disclosure that works without JavaScript.
export function EventCard({ listing: l }: { listing: Listing }) {
  const where = [l.venue, l.neighborhood, l.borough].filter(Boolean).join(", ");
  const links = listingLinks(l);
  const more = [
    l.address,
    !l.day && l.description,
    !l.day && l.scheduleText,
    l.eligibility,
    l.registrationNotes,
  ].filter(Boolean);

  return (
    <li
      id={cardAnchor(l.sessionId)}
      data-listing={l.id}
      className="scroll-mt-14 border border-border bg-card p-4 target:border-primary hover:border-rule sm:p-5"
    >
      <p className="text-sm font-semibold text-muted-foreground">
        {timeRange(l) ?? "Time not listed"}
        {l.discipline && <span className="font-normal"> · {l.discipline}</span>}
      </p>
      <h4 className="mt-1 font-heading text-xl leading-tight font-bold">{l.title}</h4>

      <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
        <MapPinIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {where || "Location not listed"}
      </p>
      {l.ages && (
        <p className="mt-1 flex items-start gap-2 text-sm text-muted-foreground">
          <UsersIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {l.ages}
        </p>
      )}

      <div className="mt-3 text-sm">
        <CostMark status={l.costStatus} />
        {l.evidence ? (
          <blockquote className="mt-1.5 border-l-2 border-primary pl-3 text-foreground/85">
            &ldquo;{l.evidence.quote}&rdquo;
            <footer className="mt-0.5 text-xs text-muted-foreground">
              {links.evidenceHref ? (
                <OutboundLink href={links.evidenceHref}>{l.evidence.source}</OutboundLink>
              ) : (
                l.evidence.source
              )}
              , checked {shortDate(l.evidence.checkedOn)}
            </footer>
          </blockquote>
        ) : (
          <p className="mt-1.5 border-l-2 border-dashed border-input pl-3 text-muted-foreground">
            Class cost is not confirmed. Membership or session fees may apply. Check with the
            organizer before you go.
          </p>
        )}
      </div>

      {more.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-semibold text-primary">More details</summary>
          <div className="mt-2 flex flex-col gap-1">
            {l.address && <p>{l.address}</p>}
            {!l.day && l.description && <p>{l.description}</p>}
            {!l.day && l.scheduleText && <p>{l.scheduleText}</p>}
            {l.eligibility && <p>{l.eligibility}</p>}
            {l.registrationNotes && <p className="text-muted-foreground">{l.registrationNotes}</p>}
          </div>
        </details>
      )}

      {links.source || links.register ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
          {links.register && (
            <OutboundLink href={links.register.href} className={buttonVariants() + " no-underline"}>
              {links.register.label}
              <span className="sr-only"> for {l.title}</span>
            </OutboundLink>
          )}
          {links.source && (
            <OutboundLink href={links.source.href} className="font-semibold text-primary">
              {links.source.label}
              <span className="sr-only"> for {l.title}</span>
            </OutboundLink>
          )}
        </div>
      ) : null}
    </li>
  );
}
