import type { Metadata } from "next";
import Link from "next/link";

import { updateDetailsAction } from "@/app/organize/actions";
import { ActionForm } from "@/components/organize/action-form";
import { EventFields } from "@/components/organize/event-fields";
import { Frame } from "@/components/organize/frame";
import { requireAccount } from "@/server/auth";
import { load } from "@/server/db";
import { manageEvent } from "@/server/events/manage";

export const metadata: Metadata = { title: "Edit event" };

export default function EditEventPage(props: PageProps<"/organize/events/[id]/edit">) {
  return (
    <Frame>
      <EditEvent {...props} />
    </Frame>
  );
}

async function EditEvent({ params }: PageProps<"/organize/events/[id]/edit">) {
  const { id } = await params;
  const account = await requireAccount(`/organize/events/${id}/edit`);
  const event = await load(manageEvent(account, id));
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
