import { cn } from "@/lib/utils"

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {}

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-gray-200 dark:bg-gray-700",
        className
      )}
      {...props}
    />
  )
}

export function CandidatesSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="候補を生成中">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="p-4 rounded-lg border border-gray-200 bg-white">
          <div className="flex items-start gap-3">
            <Skeleton className="h-5 w-5 rounded" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-3/4" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function GraphSkeleton() {
  return (
    <div className="h-full w-full flex items-center justify-center bg-gray-50">
      <div className="space-y-8 text-center">
        <div className="flex justify-center">
          <Skeleton className="h-16 w-48 rounded-lg" />
        </div>
        <div className="flex justify-center space-x-4">
          <div className="space-y-4">
            <Skeleton className="h-12 w-40 rounded-lg" />
            <Skeleton className="h-12 w-40 rounded-lg" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-12 w-40 rounded-lg" />
            <Skeleton className="h-12 w-40 rounded-lg" />
          </div>
        </div>
        <p className="text-sm text-gray-500">グラフを構築中...</p>
      </div>
    </div>
  )
}