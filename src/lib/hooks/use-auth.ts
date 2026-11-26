"use client";
import { useCallback, useState } from "react";
import type { User } from "@/types/entities";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const refresh = useCallback(async () => {
    const res = await fetch("/api/auth/session", { cache: "no-store" });
    const payload = await res.json() as { data?: { user?: User | null } };
    setUser(payload.data?.user ?? null);
  }, []);
  return { user, refresh };
}
