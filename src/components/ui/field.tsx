import * as React from "react"
import { cn } from "cn"

// One control with its label, help and error:
//
//   <Field>
//     <Label htmlFor="title">Title</Label>
//     <Input id="title" name="title" aria-invalid={Boolean(error)} aria-describedby="title-error" />
//     <FieldError id="title-error">{error}</FieldError>
//   </Field>
function Field({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field"
      className={cn("group/field flex w-full flex-col gap-2", className)}
      {...props}
    />
  )
}

function FieldDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

// Renders nothing without a message.
function FieldError({ className, children, ...props }: React.ComponentProps<"p">) {
  if (!children) return null
  return (
    <p
      role="alert"
      data-slot="field-error"
      className={cn("text-sm font-semibold text-destructive", className)}
      {...props}
    >
      {children}
    </p>
  )
}

// Related fields under one short heading, set off from the section before it:
//
//   <FieldSet legend="Place">…fields…</FieldSet>
function FieldSet({
  legend,
  className,
  children,
  ...props
}: React.ComponentProps<"fieldset"> & { legend: React.ReactNode }) {
  return (
    <fieldset
      data-slot="field-set"
      className={cn("flex flex-col gap-5 border-t border-rule pt-6 first:border-t-0 first:pt-0", className)}
      {...props}
    >
      <legend className="float-left mb-1 w-full font-heading text-lg font-bold">{legend}</legend>
      {children}
    </fieldset>
  )
}

export { Field, FieldDescription, FieldError, FieldSet }
