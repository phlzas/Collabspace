"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { FormSkeleton } from "./form-skeleton";
import { FormStatus } from "./form-status";
import { asRecord, readString } from "./parse";
import { profileService } from "@/lib/api/services/profile";

export function ProfileForm() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["profile", "me"], queryFn: profileService.me });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [experience, setExperience] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);
  const mutation = useMutation({
    mutationFn: (body: FormData) => profileService.update(body),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["profile", "me"] });
      toast.success("Profile updated");
    },
  });

  useEffect(() => {
    const payload = asRecord(query.data);
    const data = asRecord(payload["user"] ?? payload);
    const years = data["years_of_experience"];
    setName(readString(data, "name"));
    setEmail(readString(data, "email"));
    setPhone(readString(data, "phone"));
    setJobTitle(readString(data, "job_title"));
    setExperience(typeof years === "number" && Number.isFinite(years) ? String(years) : readString(data, "years_of_experience"));
  }, [query.data]);

  if (query.isPending) return <FormSkeleton />;
  if (query.isError) return <ErrorState title="Profile unavailable" message={query.error.message || "Your profile could not be loaded."} onRetry={() => void query.refetch()} />;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new FormData();
    body.set("phone", phone);
    body.set("job_title", jobTitle);
    body.set("years_of_experience", String(Math.max(0, Number(experience) || 0)));
    if (avatar) body.set("avatar", avatar);
    mutation.mutate(body);
  }

  return <form className="form-stack profile-edit-form" onSubmit={submit}>
    <section><div><h2>Personal info</h2><p>You can update your contact information and profile photo.</p></div><div className="profile-edit-fields">
      <label>Full name<Input value={name} disabled /></label>
      <label>Email address<Input type="email" value={email} disabled /></label>
      <label>Phone number<Input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
      <label>Profile photo<Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0] ?? null; if (file && file.size > 2 * 1024 * 1024) { toast.error("Profile photos must be 2 MB or smaller."); event.target.value = ""; setAvatar(null); return; } setAvatar(file); }} /></label>
    </div></section>
    <section><div><h2>Experience</h2><p>Keep your role and experience current for your team.</p></div><div className="profile-edit-fields">
      <label>Job title<Input value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} /></label>
      <label>Years of experience<Input type="number" min={0} value={experience} onChange={(event) => setExperience(event.target.value)} /></label>
    </div></section>
    <FormStatus error={mutation.isError ? mutation.error.message : null} success={mutation.isSuccess ? "Profile updated." : null} />
    <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Saving…" : "Save profile"}</Button>
  </form>;
}
