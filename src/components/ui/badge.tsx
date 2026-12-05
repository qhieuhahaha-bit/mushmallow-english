import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground border-transparent",
        outline: "text-foreground",
        muted: "bg-muted text-muted-foreground border-transparent",
        butter: "bg-butter-soft text-butter-ink border-butter",
        blush: "bg-blush-soft text-blush-ink border-blush",
        sky: "bg-sky-soft text-sky-ink border-sky",
        sage: "bg-sage-soft text-sage-ink border-sage",
        lavender: "bg-lavender-soft text-lavender-ink border-lavender",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
