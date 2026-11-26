"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { FormSkeleton } from "./form-skeleton";
import { FormStatus } from "./form-status";
import { asRecord, readString } from "./parse";
import { useSettingsSection } from "./use-settings-section";

export function ProfileForm() {
  const { query, mutation } = useSettingsSection("profile");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [experience, setExperience] = useState("");

  useEffect(() => {
    const data = asRecord(query.data);
    const years = data["years_of_experience"];
    setName(readString(data, "name"));
    setEmail(readString(data, "email"));
    setPhone(readString(data, "phone"));
    setJobTitle(readString(data, "job_title"));
    setExperience(
      typeof years === "number" && Number.isFinite(years)
        ? String(years)
        : readString(data, "years_of_experience"),
    );
  }, [query.data]);

  if (query.isPending) return <FormSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        title="Profile unavailable"
        message={
          query.error instanceof Error
            ? query.error.message
            : "Your profile could not be loaded. Try again."
        }
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedYears = Number(experience);
    mutation.mutate(
      {
        name,
        email,
        phone,
        job_title: jobTitle,
        years_of_experience: Number.isFinite(parsedYears) ? parsedYears : 0,
      },
      { onSuccess: () => toast.success("Profile updated") },
    );
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="grid gap-2">
        Full name
        <Input value={name} onChange={(event) => setName(event.target.value)} required />
      </label>
      <label className="grid gap-2">
        Email
        <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      </label>
      <label className="grid gap-2">
        Job title
        <Input value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} />
      </label>
      <label className="grid gap-2">
        Years of experience
        <Input
          type="number"
          min={0}
          value={experience}
          onChange={(event) => setExperience(event.target.value)}
        />
      </label>
      <label className="grid gap-2">
        Phone
        <Input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
      </label>
      <FormStatus
        error={
          mutation.isError
            ? mutation.error instanceof Error
              ? mutation.error.message
              : "Unable to save your profile."
            : null
        }
        success={mutation.isSuccess ? "Profile updated." : null}
      />
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
