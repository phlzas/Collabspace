import { Skeleton } from "@/components/ui/skeleton";

export function FormSkeleton() {
  return (
    <div className="form-stack" aria-busy="true" aria-label="Loading settings">
      {[0, 1, 2, 3].map((index) => (
        <div className="grid gap-2" key={index}>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-control w-full" />
        </div>
      ))}
    </div>
  );
}
