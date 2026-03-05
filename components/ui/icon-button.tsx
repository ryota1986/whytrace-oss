/**
 * Icon Button Component
 * Atlassian-style icon button with tooltip support
 */

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const iconButtonVariants = cva(
  "inline-flex items-center justify-center rounded transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        default: "bg-transparent hover:bg-neutral-200 active:bg-neutral-300 text-neutral-700",
        primary: "bg-blue-600 hover:bg-blue-700 active:bg-blue-900 text-white",
        danger: "bg-transparent hover:bg-red-50 active:bg-red-100 text-red-600",
        selected: "bg-blue-50 text-blue-600 hover:bg-blue-100",
      },
      size: {
        sm: "h-8 w-8 p-1.5",
        default: "h-10 w-10 p-2",
        lg: "h-12 w-12 p-3",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof iconButtonVariants> {
  "aria-label": string;
}

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        type="button"
        className={cn(iconButtonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
IconButton.displayName = "IconButton"

export { IconButton, iconButtonVariants }