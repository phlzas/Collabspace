import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function Spinner({ className, label = "Loading" }: { readonly className?: string; readonly label?: string }) {
  return (
    <span role="status" aria-label={label} className={cn("inline-flex", className)}>
      <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
    </span>
  );
}
