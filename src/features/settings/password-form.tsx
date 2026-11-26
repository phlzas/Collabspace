"use client";

import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authService } from "@/lib/api/services/auth";
import { FormStatus } from "./form-status";

interface PasswordPayload {
  readonly current_password: string;
  readonly password: string;
  readonly password_confirmation: string;
}

export function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: PasswordPayload) => authService.changePassword(payload),
    onSuccess: () => {
      setCurrentPassword("");
      setPassword("");
      setConfirmation("");
      toast.success("Password changed");
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmation) {
      setValidationError("New password and confirmation must match.");
      return;
    }
    setValidationError(null);
    mutation.mutate({
      current_password: currentPassword,
      password,
      password_confirmation: confirmation,
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="grid gap-2">
        Current password
        <Input
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
        />
      </label>
      <label className="grid gap-2">
        New password
        <Input
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>
      <label className="grid gap-2">
        Confirm new password
        <Input
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          required
        />
      </label>
      <FormStatus
        error={
          validationError ??
          (mutation.isError
            ? mutation.error instanceof Error
              ? mutation.error.message
              : "Unable to change your password."
            : null)
        }
        success={mutation.isSuccess ? "Password changed." : null}
      />
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Changing…" : "Change password"}
      </Button>
    </form>
  );
}
