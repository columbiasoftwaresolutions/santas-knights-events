import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import type * as React from "react"

// A stamp: wide caps in a square outline, no fill.
const badgeVariants = cva(
  "inline-flex shrink-0 items-center rounded-sm border bg-transparent px-2 py-0.5 type-label whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-ink/30 text-foreground",
        success: "border-green text-green",
        destructive: "border-destructive text-destructive",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
