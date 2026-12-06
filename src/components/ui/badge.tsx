import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[#b9f33d]/30 bg-[#b9f33d]/10 text-[#b9f33d]",
        secondary:
          "border-[#2a3d35] bg-[#16221d] text-[#c7d4cd]",
        critical:
          "border-red-500/40 bg-red-500/15 text-red-300",
        high:
          "border-amber-500/40 bg-amber-500/15 text-amber-300",
        medium:
          "border-yellow-500/30 bg-yellow-500/10 text-yellow-200",
        low:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
        muted:
          "border-[#25352e] bg-[#111916] text-[#8ca097]",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
