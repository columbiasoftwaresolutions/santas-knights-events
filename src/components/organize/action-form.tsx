"use client";

import { useActionState, type ComponentProps, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

export interface FormState {
  error?: string;
}

// A form whose action answers with a sentence when it refuses. What was typed stays after a
// refusal, and the fields go back to their defaults after a success.
export function ActionForm({
  action,
  submit,
  label,
  confirm,
  variant,
  size,
  wide = false,
  row = false,
  children,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  // The words on the button.
  submit: string;
  // The accessible name, when the words alone do not say which row they act on.
  label?: string;
  confirm?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  // Stretches the button across the form, for the one action of a screen.
  wide?: boolean;
  // Puts the button beside the fields.
  row?: boolean;
  children?: ReactNode;
}) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form
      action={run}
      onSubmit={(event) => {
        // oxlint-disable-next-line no-alert -- a question before something that cannot be undone
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
      onReset={(event) => {
        if (state.error) event.preventDefault();
      }}
    >
      <div className={row ? "flex flex-wrap items-end gap-3" : "flex flex-col gap-5"}>
        {children}
        <div className={wide ? "grid" : undefined}>
          <Button type="submit" variant={variant} size={size} disabled={pending} aria-label={label}>
            {pending ? "One moment…" : submit}
          </Button>
        </div>
      </div>
      {state.error && (
        <div className="mt-2">
          <FieldError>{state.error}</FieldError>
        </div>
      )}
    </form>
  );
}
