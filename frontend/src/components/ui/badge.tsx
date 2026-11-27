import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-zinc-950 text-white",
        secondary: "border-zinc-200 bg-zinc-100 text-zinc-800",
        outline: "border-zinc-300 bg-white text-zinc-800",
        hinting: "border-amber-300 bg-amber-50 text-amber-900",
        queued: "border-rose-300 bg-rose-50 text-rose-900",
        clustered: "border-purple-300 bg-purple-50 text-purple-900",
        claimed: "border-sky-300 bg-sky-50 text-sky-900",
        resolved: "border-teal-300 bg-teal-50 text-teal-900",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
