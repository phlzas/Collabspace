"use client";

import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils/cn";

export function Textarea({ className, ...props }: ComponentPropsWithRef<"textarea">) {
  return (
    <textarea
      className={cn(
        "flex min-h-control w-full rounded-control border border-input bg-surface px-3 py-2 text-sm text-foreground transition-colors placeholder:text-muted-foreground placeholder:opacity-100 hover:border-primary/50 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-muted disabled:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}
