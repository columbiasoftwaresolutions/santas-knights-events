import Link from "next/link";

import { updateDetailsAction } from "@/app/organize/actions";
import { ActionForm } from "@/components/organize/action-form";
import { EventFields } from "@/components/organize/event-fields";
import type { EventPage } from "@/lib/events/schema";

// The edit-details page for one event. `id` is the event id from the URL.
export function EditEventView({ id, event }: { id: string; event: EventPage }) {
  return (
    <>
      <Link
        href={`/organize/events/${id}`}
        className="text-sm font-semibold text-primary underline underline-offset-4"
      >
        Back to {event.title}
      </Link>
      <h1 className="display mt-3 text-4xl sm:text-5xl">Edit details</h1>
      <div className="mt-8">
        <ActionForm action={updateDetailsAction.bind(null, id)} submit="Save changes">
          <EventFields event={event} />
        </ActionForm>
      </div>
    </>
  );
}
