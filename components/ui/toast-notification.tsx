import * as React from "react"
import { CheckCircle2, XCircle, AlertCircle, Info } from "lucide-react"
import { cn } from "@/lib/utils"

export interface ToastNotificationProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "success" | "error" | "warning" | "info"
  title: string
  description?: string
}

const ToastNotification = React.forwardRef<HTMLDivElement, ToastNotificationProps>(
  ({ className, variant = "info", title, description, ...props }, ref) => {
    const variants = {
      success: {
        icon: CheckCircle2,
        iconClass: "text-green-600",
        bg: "bg-green-50 border-green-200",
        title: "text-green-900",
        description: "text-green-700"
      },
      error: {
        icon: XCircle,
        iconClass: "text-red-600",
        bg: "bg-red-50 border-red-200",
        title: "text-red-900",
        description: "text-red-700"
      },
      warning: {
        icon: AlertCircle,
        iconClass: "text-amber-600",
        bg: "bg-amber-50 border-amber-200",
        title: "text-amber-900",
        description: "text-amber-700"
      },
      info: {
        icon: Info,
        iconClass: "text-blue-600",
        bg: "bg-blue-50 border-blue-200",
        title: "text-blue-900",
        description: "text-blue-700"
      }
    }

    const variantStyles = variants[variant]
    const Icon = variantStyles.icon

    return (
      <div
        ref={ref}
        className={cn(
          "pointer-events-auto flex w-full max-w-md rounded-lg border p-4 shadow-lg",
          "animate-in slide-in-from-top-full duration-300",
          variantStyles.bg,
          className
        )}
        {...props}
      >
        <div className="flex-shrink-0">
          <Icon className={cn("h-6 w-6", variantStyles.iconClass)} />
        </div>
        <div className="ml-3 flex-1">
          <p className={cn("text-sm font-medium", variantStyles.title)}>
            {title}
          </p>
          {description && (
            <p className={cn("mt-1 text-sm", variantStyles.description)}>
              {description}
            </p>
          )}
        </div>
      </div>
    )
  }
)
ToastNotification.displayName = "ToastNotification"

export { ToastNotification }