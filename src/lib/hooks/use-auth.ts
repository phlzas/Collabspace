"use client";
import { useCallback, useState } from "react";
import { redirectToLogin } from "@/lib/auth/client-redirect";
import type { User } from "@/types/entities";

export type AuthStatus = "anonymous" | "invalid" | "unavailable" | "valid";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("anonymous");

  const refresh = useCallback(async () => {
    const res = await fetch("/api/auth/session", { cache: "no-store" });
    if (res.status === 401) {
      setUser(null);
      setStatus("invalid");
      redirectToLogin("session-expired");
      return;
    }
    if (!res.ok) {
      setUser(null);
      setStatus("unavailable");
      return;
    }
    const payload = await res.json() as {
      data?: { authenticated?: boolean; user?: User | null };
    };
    const data = payload.data;
    setUser(data?.user ?? null);
    setStatus(data?.authenticated === true ? "valid" : "anonymous");
  }, []);

  return { user, status, refresh };
}
