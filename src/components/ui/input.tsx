"use client";

import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils/cn";

export function Input({ className, type = "text", ...props }: ComponentPropsWithRef<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-control w-full rounded-control border border-input bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
