import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils/cn";

export function Skeleton({ className, ...props }: ComponentPropsWithRef<"div">) {
  return <div className={cn("animate-pulse rounded-control bg-muted", className)} {...props} />;
}
