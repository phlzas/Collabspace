"use client";

import Link from "next/link";
import { useState } from "react";
import { request } from "@/lib/api/client";

type Step = "email" | "otp" | "password";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (step === "email") {
        await request("/auth/forgot-password", { method: "POST", body: { email } });
        setStep("otp");
        setMessage("If the address is registered, a reset code has been sent.");
      } else if (step === "otp") {
        await request("/auth/verify-reset-otp", { method: "POST", body: { email, otp } });
        setStep("password");
      } else {
        if (password !== confirmation) throw new Error("Passwords do not match.");
        await request("/auth/reset-password", { method: "POST", body: { email, otp, password, password_confirmation: confirmation } });
        setMessage("Your password has been reset. Sign in with your new password.");
      }
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "We couldn’t complete that step. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<Step, string> = { email: "Reset your password", otp: "Enter your reset code", password: "Choose a new password" };
  const descriptions: Record<Step, string> = { email: "Enter your account email and we’ll send you a reset code.", otp: "Enter the six-digit code sent to your email.", password: "Choose a new password for your account." };

  return <div className="auth-card">
    <span className="eyebrow">ACCOUNT RECOVERY</span>
    <h2>{titles[step]}</h2>
    <p className="muted">{descriptions[step]}</p>
    <form className="form-stack" onSubmit={(event) => void submit(event)}>
      {step === "email" && <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required placeholder="you@company.com"/></label>}
      {step === "otp" && <label>Six-digit code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/gu, ""))} placeholder="123456"/></label>}
      {step === "password" && <><label>New password<input type="password" minLength={8} autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters"/></label><label>Confirm new password<input type="password" minLength={8} autoComplete="new-password" required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="Re-enter your password"/></label></>}
      {message && <p className="form-status" role="status">{message}</p>}
      <button className="button-primary full" disabled={busy}>{busy ? "Please wait…" : step === "email" ? "Send reset code" : step === "otp" ? "Verify code" : "Reset password"}</button>
    </form>
    <p className="auth-bottom"><Link href="/login">Back to sign in</Link></p>
  </div>;
}
