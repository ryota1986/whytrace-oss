import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-all",
  {
    variants: {
      variant: {
        default:
          "bg-blue-50 text-blue-600 border border-blue-100",
        secondary:
          "bg-neutral-200 text-neutral-700 border border-neutral-300",
        destructive:
          "bg-red-50 text-red-600 border border-red-100",
        success:
          "bg-green-50 text-green-700 border border-green-100",
        warning:
          "bg-yellow-50 text-yellow-700 border border-yellow-400",
        outline: "border border-neutral-300 text-neutral-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }