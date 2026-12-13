import Link from "next/link";

import { ActionForm } from "@/components/organize/action-form";
import { longDate, STATUS_LABEL } from "@/components/organize/format";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ReviewedHost } from "@/lib/events/schema";

import { moderateEventAction, reviewHostAction } from "./actions";

const STATE = {
  active: { title: "Active hosts", empty: "No active hosts yet." },
  suspended: { title: "Suspended", empty: null },
} as const;

type HostEventProps = { host: ReviewedHost; event: ReviewedHost["events"][number] };

function HostEvent({ host, event }: HostEventProps) {
  const listed = host.state === "active" && event.status !== "draft" && !event.hidden;
  const reports = event.reports.map((report) => report.id);
  const flagged = reports.length > 0;
  const Heading = flagged ? "h3" : "h4";
  return (
    <li id={`event-${event.id}`} className="py-4">
      {flagged && (
        <p className="mb-2 flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="destructive">
            {reports.length} {reports.length === 1 ? "report" : "reports"}
          </Badge>
          <a href={`#host-${host.id}`} className="link wrap-anywhere">
            {host.name}
          </a>
          {host.state === "suspended" && " · Suspended"}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Heading className="font-semibold wrap-anywhere">
          {listed ? (
            <Link href={`/e/${event.slug}`} className="inline-block py-1 link">
              {event.title}
            </Link>
          ) : (
            event.title
          )}
        </Heading>
        {event.hidden && <Badge variant="destructive">Hidden</Badge>}
        {(!event.hidden || event.status === "cancelled") && (
          <Badge>{STATUS_LABEL[event.status]}</Badge>
        )}
      </div>
      <p className="mt-1 text-sm wrap-anywhere">
        {event.activity}
        {event.ages && `, ${event.ages}`}. {event.place}.{" "}
        {event.status !== "cancelled" &&
          (event.nextDay ? `Next on ${longDate(event.nextDay)}.` : "No upcoming date.")}
      </p>
      {event.description && (
        <p className="mt-2 max-w-prose text-sm wrap-anywhere whitespace-pre-wrap text-muted-foreground">
          {event.description}
        </p>
      )}
      {flagged && (
        <ul className="my-4 max-w-prose space-y-3 border-l-2 border-ink pl-4">
          {event.reports.map((report) => (
            <li key={report.id}>
              <time className="text-sm text-muted-foreground" dateTime={report.day}>
                {longDate(report.day)}
              </time>
              <p className="wrap-anywhere whitespace-pre-wrap">{report.reason}</p>
            </li>
          ))}
        </ul>
      )}
      {event.status !== "draft" && (
        <div className="mt-3 flex flex-wrap gap-3">
          {flagged && (
            <ActionForm
              action={moderateEventAction.bind(null, event.id, "dismissed", reports)}
              submit={reports.length === 1 ? "Dismiss report" : "Dismiss reports"}
              label={`Dismiss reports for ${event.title}`}
            />
          )}
          <ActionForm
            action={moderateEventAction.bind(
              null,
              event.id,
              event.hidden ? "restored" : "hidden",
              reports,
            )}
            submit={event.hidden ? "Restore page" : "Hide page"}
            label={`${event.hidden ? "Restore" : "Hide"} page for ${event.title}`}
            confirm={
              event.hidden
                ? undefined
                : `Hide ${event.title}? The public page goes offline. Active tickets go on hold and sign-ups stop until it is restored.`
            }
            variant="outline"
          />
          {event.status === "published" && (
            <ActionForm
              action={moderateEventAction.bind(null, event.id, "cancelled", reports)}
              submit="Cancel event"
              label={`Cancel event ${event.title}`}
              confirm={`Permanently cancel ${event.title} for all dates? Everyone loses their spot or waitlist place. No emails will be sent. This cannot be undone.`}
              variant="destructive"
            />
          )}
        </div>
      )}
    </li>
  );
}

function ReportQueue({ hosts }: { hosts: ReviewedHost[] }) {
  const flagged = hosts
    .flatMap((host) =>
      host.events.filter((event) => event.reports.length > 0).map((event) => ({ host, event })),
    )
    .toSorted((a, b) => a.event.reports[0]!.day.localeCompare(b.event.reports[0]!.day));
  return (
    <section className="mt-8">
      <h2 className="border-t-2 border-ink pt-4 type-heading">
        Flagged events <span className="text-muted-foreground">{flagged.length}</span>
      </h2>
      {flagged.length ? (
        <ul className="mt-2 divide-y divide-rule">
          {flagged.map(({ host, event }) => (
            <HostEvent key={event.id} host={host} event={event} />
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">No reports waiting for review.</p>
      )}
    </section>
  );
}

function Host({ host }: { host: ReviewedHost }) {
  return (
    <li id={`host-${host.id}`} className="py-6">
      <h3 className="type-subhead wrap-anywhere">{host.name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">Joined {longDate(host.since)}</p>
      <ul className="mt-2 text-sm">
        {host.emails.map((email) => (
          <li key={email}>
            <a href={`mailto:${email}`} className="inline-block py-1 link wrap-anywhere">
              {email}
            </a>
          </li>
        ))}
      </ul>
      {host.note && <p className="mt-2 text-sm wrap-anywhere">Last note: {host.note}</p>}

      {host.events.length > 0 ? (
        <ul className="mt-3 divide-y divide-rule border-y border-rule">
          {host.events.map((event) =>
            event.reports.length ? (
              <li key={event.id} className="py-3">
                <a href={`#event-${event.id}`} className="link wrap-anywhere">
                  {event.title} · See reports
                </a>
              </li>
            ) : (
              <HostEvent key={event.id} host={host} event={event} />
            ),
          )}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">No events yet.</p>
      )}

      <div className="mt-4 flex flex-col gap-4">
        {host.state === "suspended" && (
          <ActionForm
            action={reviewHostAction.bind(null, host.id, "reinstated")}
            submit="Lift suspension"
            label={`Lift suspension of ${host.name}`}
          />
        )}
        {host.state !== "suspended" && (
          <details>
            <summary className="disclosure py-2 text-sm text-destructive">
              Suspend
              <span className="sr-only"> {host.name}</span>
            </summary>
            <div className="mt-3">
              <ActionForm
                action={reviewHostAction.bind(null, host.id, "suspended")}
                submit="Suspend host"
                variant="destructive"
              >
                <Field>
                  <Label htmlFor={`note-${host.id}`}>Reason (only staff see this)</Label>
                  <Input id={`note-${host.id}`} name="note" required maxLength={500} />
                </Field>
                <p className="max-w-prose text-sm">
                  All of this host’s events go offline. Tickets go on hold and the host loses access
                  to sign-up lists. Contact families directly. No email is sent.
                </p>
              </ActionForm>
            </div>
          </details>
        )}
      </div>
    </li>
  );
}

// Every host in the order staff work through them. `hosts` is sorted already.
export function HostsView({ hosts }: { hosts: ReviewedHost[] }) {
  const byState = Map.groupBy(hosts, (host) => host.state);
  return (
    <>
      <Link href="/organize" className="-my-2 inline-block py-2 text-sm link">
        Events you organize
      </Link>
      <h1 className="mt-3 type-title">Moderation</h1>
      <p className="mt-4 type-prose">
        Reports leave events live. Dismiss a report to keep the event as it is, hide the page to
        pause sign-ups, or cancel the event permanently.
      </p>
      <ReportQueue hosts={hosts} />
      <p className="mt-10 text-sm text-muted-foreground">
        Host email addresses are unverified. No emails are sent when you take action.
      </p>
      {(["active", "suspended"] as const).map((state) => {
        const group = byState.get(state) ?? [];
        const { title, empty } = STATE[state];
        if (group.length === 0 && !empty) return null;
        return (
          <section key={state} className="mt-10 sm:mt-12">
            <h2 className="border-t-2 border-ink pt-4 type-heading">
              {title} <span className="text-muted-foreground">{group.length}</span>
            </h2>
            {group.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
            ) : (
              <ul className="divide-y-2 divide-ink">
                {group.map((host) => (
                  <Host key={host.id} host={host} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </>
  );
}
