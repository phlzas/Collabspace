"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      theme="light"
      position="top-right"
      toastOptions={{
        classNames: {
          toast: "rounded-card border border-border bg-surface text-foreground shadow-popover",
          title: "text-sm font-semibold",
          description: "text-sm text-muted-foreground",
          actionButton: "rounded-control bg-primary text-primary-foreground",
          cancelButton: "rounded-control bg-muted text-foreground",
        },
      }}
    />
  );
}
