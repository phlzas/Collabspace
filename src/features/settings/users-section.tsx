"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { RecordsTable } from "@/components/common/records-table";
import { records } from "@/lib/api/services/workspace";
import { parseRole, ROLES } from "@/lib/auth/roles";
import type { Role } from "@/types/entities";
import { FormStatus } from "./form-status";
import { useSettingsSection } from "./use-settings-section";

export function UsersSection() {
  const { query, mutation } = useSettingsSection("users");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("Team Member");
  const [filter, setFilter] = useState("");

  const rows = records(query.data).filter((row) => {
    const term = filter.trim().toLowerCase();
    if (term === "") return true;
    return Object.values(row).some((value) => String(value).toLowerCase().includes(term));
  });

  function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutation.mutate(
      { name, email, role },
      {
        onSuccess: () => {
          setName("");
          setEmail("");
          setRole("Team Member");
          toast.success("Invitation sent");
        },
      },
    );
  }

  return (
    <div className="grid gap-5">
      <form className="form-stack" onSubmit={invite}>
        <span className="eyebrow">INVITE MEMBER</span>
        <label className="grid gap-2">
          Full name
          <Input value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className="grid gap-2">
          Email
          <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <div className="grid gap-2">
          <Label htmlFor="users-role">Workspace role</Label>
          <Select
            value={role}
            onValueChange={(value) => {
              const parsed = parseRole(value);
              if (parsed !== null) setRole(parsed);
            }}
          >
            <SelectTrigger id="users-role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <FormStatus
          error={
            mutation.isError
              ? mutation.error instanceof Error
                ? mutation.error.message
                : "Unable to send the invitation."
              : null
          }
          success={mutation.isSuccess ? "Invitation sent." : null}
        />
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Sending…" : "Send invitation"}
        </Button>
      </form>

      <section className="grid gap-3" aria-label="Workspace members">
        <div className="section-heading">
          <div>
            <h2>Members</h2>
            <p>People with access to this workspace.</p>
          </div>
          <Input
            className="max-w-[220px]"
            aria-label="Filter members"
            placeholder="Filter members"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>
        {query.isError ? (
          <ErrorState
            title="Members unavailable"
            message={
              query.error instanceof Error
                ? query.error.message
                : "The member list could not be loaded. Try again."
            }
            onRetry={() => {
              void query.refetch();
            }}
          />
        ) : query.isPending ? (
          <div className="table-loading" aria-busy="true">
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} className="h-3 w-4/5" />
            ))}
          </div>
        ) : (
          <RecordsTable rows={rows} empty="No members match this filter." />
        )}
      </section>
    </div>
  );
}
