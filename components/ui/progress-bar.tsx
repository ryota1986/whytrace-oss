/**
 * Progress Bar Component
 * Atlassian-style progress indicator
 */

import * as React from "react"
import { cn } from "@/lib/utils"

interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  size?: "sm" | "default" | "lg";
  variant?: "default" | "success" | "warning" | "danger";
  showLabel?: boolean;
  label?: string;
}

export function ProgressBar({
  value,
  max = 100,
  size = "default",
  variant = "default",
  showLabel = false,
  label,
  className,
  ...props
}: ProgressBarProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  
  const sizeClasses = {
    sm: "h-1",
    default: "h-2",
    lg: "h-3",
  };
  
  const variantClasses = {
    default: "bg-blue-600",
    success: "bg-green-700",
    warning: "bg-yellow-400",
    danger: "bg-red-600",
  };
  
  return (
    <div className={cn("w-full", className)} {...props}>
      {(showLabel || label) && (
        <div className="mb-2 flex justify-between text-sm">
          <span className="text-neutral-700">{label || "Progress"}</span>
          <span className="text-neutral-600">{Math.round(percentage)}%</span>
        </div>
      )}
      
      <div
        className={cn(
          "w-full overflow-hidden rounded-full bg-neutral-200",
          sizeClasses[size]
        )}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div
          className={cn(
            "h-full transition-all duration-300 ease-out",
            variantClasses[variant]
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}