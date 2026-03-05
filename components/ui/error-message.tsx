import * as React from "react"
import { AlertCircle, XCircle, AlertTriangle, Info, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "./button"

export interface ErrorMessageProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "error" | "warning" | "info"
  title?: string
  message: string
  onRetry?: () => void
  onDismiss?: () => void
}

const ErrorMessage = React.forwardRef<HTMLDivElement, ErrorMessageProps>(
  ({ className, variant = "error", title, message, onRetry, onDismiss, ...props }, ref) => {
    const variants = {
      error: {
        bg: "bg-red-50 dark:bg-red-900/20",
        border: "border-red-200 dark:border-red-800",
        icon: XCircle,
        iconClass: "text-red-600 dark:text-red-400",
        titleClass: "text-red-900 dark:text-red-100",
        messageClass: "text-red-700 dark:text-red-300"
      },
      warning: {
        bg: "bg-amber-50 dark:bg-amber-900/20",
        border: "border-amber-200 dark:border-amber-800",
        icon: AlertTriangle,
        iconClass: "text-amber-600 dark:text-amber-400",
        titleClass: "text-amber-900 dark:text-amber-100",
        messageClass: "text-amber-700 dark:text-amber-300"
      },
      info: {
        bg: "bg-blue-50 dark:bg-blue-900/20",
        border: "border-blue-200 dark:border-blue-800",
        icon: Info,
        iconClass: "text-blue-600 dark:text-blue-400",
        titleClass: "text-blue-900 dark:text-blue-100",
        messageClass: "text-blue-700 dark:text-blue-300"
      }
    }

    const variantStyles = variants[variant]
    const Icon = variantStyles.icon

    return (
      <div
        ref={ref}
        role="alert"
        aria-live="polite"
        className={cn(
          "relative rounded-lg border p-4",
          variantStyles.bg,
          variantStyles.border,
          className
        )}
        {...props}
      >
        <div className="flex">
          <div className="flex-shrink-0">
            <Icon className={cn("h-5 w-5", variantStyles.iconClass)} aria-hidden="true" />
          </div>
          <div className="ml-3 flex-1">
            {title && (
              <h3 className={cn("text-sm font-medium", variantStyles.titleClass)}>
                {title}
              </h3>
            )}
            <div className={cn("text-sm", title && "mt-1", variantStyles.messageClass)}>
              {message}
            </div>
            {(onRetry || onDismiss) && (
              <div className="mt-4 flex gap-2">
                {onRetry && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onRetry}
                    className="gap-2"
                  >
                    <RefreshCw className="h-3 w-3" />
                    再試行
                  </Button>
                )}
                {onDismiss && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={onDismiss}
                  >
                    閉じる
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }
)
ErrorMessage.displayName = "ErrorMessage"

export { ErrorMessage }