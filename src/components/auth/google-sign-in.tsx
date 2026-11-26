"use client";

import { useState } from "react";

type GoogleResponse = {
  success?: boolean;
  message?: string;
  data?: { authorization_url?: string };
};

export function GoogleSignIn() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/gateway/auth/social/google/redirect", {
        headers: { Accept: "application/json" },
      });
      const payload = (await response.json()) as GoogleResponse;
      const authorizationUrl = payload.data?.authorization_url;
      if (!response.ok || !payload.success || !authorizationUrl) {
        throw new Error(payload.message ?? "Google sign-in is unavailable right now.");
      }

      const destination = new URL(authorizationUrl);
      if (destination.hostname !== "accounts.google.com" || destination.protocol !== "https:") {
        throw new Error("The Google sign-in address is invalid. Please contact your workspace administrator.");
      }
      const callback = destination.searchParams.get("redirect_uri");
      if (callback) {
        const callbackUrl = new URL(callback);
        if (["localhost", "127.0.0.1", "::1"].includes(callbackUrl.hostname)) {
          throw new Error("Google sign-in is not configured for this website yet. Use email and password for now.");
        }
      }
      window.location.assign(destination.href);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Google sign-in is unavailable right now.");
      setBusy(false);
    }
  }

  return <div className="google-signin"><button type="button" className="button-google full" onClick={() => void start()} disabled={busy}>{busy ? "Connecting…" : <><span aria-hidden="true" className="google-g">G</span> Continue with Google</>}</button>{error && <p className="form-error" role="alert">{error}</p>}</div>;
}
