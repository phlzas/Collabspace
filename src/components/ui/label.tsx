"use client";

import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils/cn";

export function Label({ className, ...props }: ComponentPropsWithRef<"label">) {
  return (
    <label
      className={cn("text-sm font-medium leading-none text-foreground", className)}
      {...props}
    />
  );
}
