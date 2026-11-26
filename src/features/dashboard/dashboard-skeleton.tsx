import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="dashboard-loading" aria-label="Loading dashboard" aria-busy="true">
      <div className="dashboard-metric-skeletons">
        {[1, 2, 3, 4].map((item) => (
          <div className="dashboard-metric-skeleton" key={item}>
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="mt-4 h-7 w-1/3" />
            <Skeleton className="mt-3 h-2 w-3/4" />
          </div>
        ))}
      </div>
      <div className="dashboard-content-skeletons">
        <div className="dashboard-block-skeleton dashboard-chart-skeleton">
          <Skeleton className="h-4 w-1/3" />
          <div className="dashboard-chart-bars">
            {[43, 68, 54, 83, 61, 92, 73, 50, 77, 64, 88, 70].map((height, index) => (
              <Skeleton key={index} style={{ height: `${height}%` }} />
            ))}
          </div>
        </div>
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <div className="dashboard-block-skeleton" key={item}>
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="mt-6 h-8 w-full" />
            <Skeleton className="mt-3 h-8 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
