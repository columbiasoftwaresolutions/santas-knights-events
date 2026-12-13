import Link from "next/link";

import { ActionForm } from "@/components/organize/action-form";
import { longDate, STATUS_LABEL } from "@/components/organize/format";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ReviewedHost } from "@/lib/events/schema";

import { reviewHostAction, setEventHiddenAction } from "./actions";

const STATE = {
  active: { title: "Active hosts", empty: "No active hosts yet." },
  suspended: { title: "Suspended", empty: null },
} as const;

function HostEvent({ host, event }: { host: ReviewedHost; event: ReviewedHost["events"][number] }) {
  const listed = host.state === "active" && event.status === "published" && !event.hidden;
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h4 className="font-semibold wrap-anywhere">
          {listed ? (
            <Link href={`/e/${event.slug}`} className="inline-block py-1 link">
              {event.title}
            </Link>
          ) : (
            event.title
          )}
        </h4>
        <Badge variant={event.hidden ? "destructive" : "default"}>
          {event.hidden ? "Hidden" : STATUS_LABEL[event.status]}
        </Badge>
      </div>
      <p className="mt-1 text-sm wrap-anywhere">
        {event.activity}
        {event.ages && `, ${event.ages}`}. {event.place}.{" "}
        {event.nextDay ? `Next on ${longDate(event.nextDay)}.` : "No upcoming date."}
      </p>
      {event.description && (
        <p className="mt-2 max-w-prose text-sm wrap-anywhere whitespace-pre-wrap text-muted-foreground">
          {event.description}
        </p>
      )}
      {host.state === "active" && event.status === "published" && (
        <div className="mt-3">
          <ActionForm
            action={setEventHiddenAction.bind(null, event.id, !event.hidden)}
            submit={event.hidden ? "Show this event again" : "Hide this event"}
            label={`${event.hidden ? "Show" : "Hide"} ${event.title}`}
            confirm={
              event.hidden
                ? undefined
                : `Hide ${event.title}? Sign-ups stop and tickets go on hold until you show it again.`
            }
            variant="outline"
            size="lg"
          />
        </div>
      )}
    </li>
  );
}

function Host({ host }: { host: ReviewedHost }) {
  return (
    <li className="py-6">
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
          {host.events.map((event) => (
            <HostEvent key={event.id} host={host} event={event} />
          ))}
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
        Hosts can publish right away. Check contact details before relying on them. Email addresses
        here are unverified.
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
