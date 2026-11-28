"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { z } from "zod";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import {
  redirectReasonFromSearch,
  safeRedirectTarget,
  type AuthRedirectReason,
} from "@/lib/auth/redirect";

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

const REASON_MESSAGES: Record<AuthRedirectReason, string> = {
  "auth-required": "Sign in to continue to that page.",
  "session-expired": "Your session expired. Sign in again to continue.",
  "session-unavailable": "We couldn't verify your session. Sign in to try again.",
  "insufficient-role": "Your account doesn't have access to that page. Sign in with an authorized account.",
};

function LoginForm() {
  const router = useRouter();
  const query = useSearchParams();
  const [origin, setOrigin] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const redirectTarget =
    origin === "" ? "/" : (safeRedirectTarget(query.get("redirectTo"), origin) ?? "/");
  const signupHref =
    redirectTarget === "/"
      ? "/signup"
      : `/signup?redirectTo=${encodeURIComponent(redirectTarget)}`;
  const reason = redirectReasonFromSearch(query.toString());
  const notice = reason === null ? null : REASON_MESSAGES[reason];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter your email and password.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed.data, remember }),
      });
      const data = await res.json() as { success?: boolean; message?: string };
      if (!res.ok || !data.success) throw new Error(data.message ?? "Unable to sign in.");
      router.replace(safeRedirectTarget(query.get("redirectTo"), origin) ?? "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <span className="eyebrow">WELCOME BACK</span>
      <h2>Sign in to your workspace</h2>
      <p className="muted">Enter your details to continue to CollabSpace.</p>
      {notice !== null && <p className="muted" role="status">{notice}</p>}
      <GoogleSignIn />
      <div className="auth-divider"><span>or sign in with email</span></div>
      <form onSubmit={(e) => void submit(e)} className="form-stack">
        <label>
          Email address
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoComplete="email" required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" required />
        </label>
        <div className="auth-form-options">
          <label className="remember-option"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me</label>
          <Link href="/forgot-password">Forgot password?</Link>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button-primary full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="auth-bottom">New to CollabSpace? <Link href={signupHref}>Create an account</Link></p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
