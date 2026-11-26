"use client";

import Link from "next/link";
import { useState } from "react";
import { GoogleSignIn } from "@/components/auth/google-sign-in";

type RegisterResponse = { success?: boolean; message?: string; errors?: Record<string, string[]> };

export default function SignupPage() {
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setIsError(false);
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirmation = String(form.get("password_confirmation") ?? "");
    if (password !== confirmation) {
      setMessage("Passwords do not match.");
      setIsError(true);
      setBusy(false);
      return;
    }
    const body = Object.fromEntries(form.entries());
    try {
      const response = await fetch("/api/gateway/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as RegisterResponse;
      if (!response.ok || !payload.success) {
        const firstFieldError = Object.values(payload.errors ?? {}).flat()[0];
        throw new Error(firstFieldError ?? payload.message ?? "Could not create account.");
      }
      setMessage(payload.message ?? "Account created. You can sign in now.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not create account. Please try again.");
      setIsError(true);
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth-card">
    <span className="eyebrow">GET STARTED</span>
    <h2>Create your account</h2>
    <p className="muted">Set up your CollabSpace workspace.</p>
    <GoogleSignIn />
    <div className="auth-divider"><span>or sign up with email</span></div>
    <form className="form-stack" onSubmit={(event) => void submit(event)}>
      <label>Full name<input name="name" required autoComplete="name" placeholder="Your name"/></label>
      <label>Email address<input name="email" type="email" required autoComplete="email" placeholder="you@company.com"/></label>
      <label>Password<input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters"/></label>
      <label>Confirm password<input name="password_confirmation" type="password" required minLength={8} autoComplete="new-password" placeholder="Re-enter your password"/></label>
      {message && <p className={isError ? "form-error" : "form-success"} role={isError ? "alert" : "status"}>{message}</p>}
      <button className="button-primary full" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
    </form>
    <p className="auth-bottom">Already have an account? <Link href="/login">Sign in</Link></p>
  </div>;
}
