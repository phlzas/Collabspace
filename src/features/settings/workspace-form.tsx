"use client";

import { useEffect, useState, type FormEvent } from "react";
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
import { FormSkeleton } from "./form-skeleton";
import { FormStatus } from "./form-status";
import { asRecord, readBoolean, readString } from "./parse";
import { ToggleRow } from "./toggle-row";
import { useSettingsSection } from "./use-settings-section";

interface WorkspacePreferences {
  readonly workspace_name: string;
  readonly timezone: string;
  readonly default_visibility: string;
  readonly allow_member_invites: boolean;
  readonly require_project_approval: boolean;
}

const defaults: WorkspacePreferences = {
  workspace_name: "Collabspace",
  timezone: "UTC",
  default_visibility: "workspace",
  allow_member_invites: true,
  require_project_approval: false,
};

const timezones = ["UTC", "America/New_York", "Europe/London", "Asia/Calcutta", "Australia/Sydney"] as const;
const visibilities = [
  { value: "private", label: "Private" },
  { value: "workspace", label: "Workspace" },
  { value: "public", label: "Public" },
] as const;

export function WorkspaceForm() {
  const { query, mutation } = useSettingsSection("workspace");
  const [preferences, setPreferences] = useState<WorkspacePreferences>(defaults);

  useEffect(() => {
    const data = asRecord(query.data);
    setPreferences({
      workspace_name: readString(data, "workspace_name", defaults.workspace_name),
      timezone: readString(data, "timezone", defaults.timezone),
      default_visibility: readString(data, "default_visibility", defaults.default_visibility),
      allow_member_invites: readBoolean(data, "allow_member_invites", defaults.allow_member_invites),
      require_project_approval: readBoolean(
        data,
        "require_project_approval",
        defaults.require_project_approval,
      ),
    });
  }, [query.data]);

  if (query.isPending) return <FormSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        title="Workspace settings unavailable"
        message={
          query.error instanceof Error
            ? query.error.message
            : "Workspace settings could not be loaded. Try again."
        }
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutation.mutate(preferences, {
      onSuccess: () => toast.success("Workspace settings saved"),
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="grid gap-2">
        Workspace name
        <Input
          value={preferences.workspace_name}
          onChange={(event) =>
            setPreferences((current) => ({ ...current, workspace_name: event.target.value }))
          }
          required
        />
      </label>
      <div className="grid gap-2">
        <Label htmlFor="workspace-timezone">Timezone</Label>
        <Select
          value={preferences.timezone}
          onValueChange={(value) =>
            setPreferences((current) => ({ ...current, timezone: value }))
          }
        >
          <SelectTrigger id="workspace-timezone">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {timezones.map((timezone) => (
              <SelectItem key={timezone} value={timezone}>
                {timezone}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="workspace-visibility">Default project visibility</Label>
        <Select
          value={preferences.default_visibility}
          onValueChange={(value) =>
            setPreferences((current) => ({ ...current, default_visibility: value }))
          }
        >
          <SelectTrigger id="workspace-visibility">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {visibilities.map((visibility) => (
              <SelectItem key={visibility.value} value={visibility.value}>
                {visibility.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <ToggleRow
        id="workspace-invites"
        label="Allow member invites"
        description="Members can invite new people to the workspace."
        checked={preferences.allow_member_invites}
        onCheckedChange={(checked) =>
          setPreferences((current) => ({ ...current, allow_member_invites: checked }))
        }
      />
      <ToggleRow
        id="workspace-approval"
        label="Require project approval"
        description="New projects stay hidden until an administrator approves them."
        checked={preferences.require_project_approval}
        onCheckedChange={(checked) =>
          setPreferences((current) => ({ ...current, require_project_approval: checked }))
        }
      />
      <FormStatus
        error={
          mutation.isError
            ? mutation.error instanceof Error
              ? mutation.error.message
              : "Unable to save workspace settings."
            : null
        }
        success={mutation.isSuccess ? "Workspace settings saved." : null}
      />
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Saving…" : "Save workspace settings"}
      </Button>
    </form>
  );
}
