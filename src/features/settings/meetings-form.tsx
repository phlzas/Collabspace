"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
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

interface MeetingPreferences {
  readonly default_duration: string;
  readonly reminder_minutes: string;
  readonly auto_record: boolean;
  readonly join_with_video: boolean;
  readonly mute_on_join: boolean;
}

const defaults: MeetingPreferences = {
  default_duration: "30",
  reminder_minutes: "10",
  auto_record: false,
  join_with_video: true,
  mute_on_join: true,
};

const durations = ["15", "30", "45", "60"] as const;
const reminders = ["0", "5", "10", "15", "30"] as const;

export function MeetingsForm() {
  const { query, mutation } = useSettingsSection("meetings");
  const [preferences, setPreferences] = useState<MeetingPreferences>(defaults);

  useEffect(() => {
    const data = asRecord(query.data);
    setPreferences({
      default_duration: readString(data, "default_duration", defaults.default_duration),
      reminder_minutes: readString(data, "reminder_minutes", defaults.reminder_minutes),
      auto_record: readBoolean(data, "auto_record", defaults.auto_record),
      join_with_video: readBoolean(data, "join_with_video", defaults.join_with_video),
      mute_on_join: readBoolean(data, "mute_on_join", defaults.mute_on_join),
    });
  }, [query.data]);

  if (query.isPending) return <FormSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        title="Meeting preferences unavailable"
        message={
          query.error instanceof Error
            ? query.error.message
            : "Meeting preferences could not be loaded. Try again."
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
      onSuccess: () => toast.success("Meeting preferences saved"),
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <div className="grid gap-2">
        <Label htmlFor="meetings-duration">Default duration</Label>
        <Select
          value={preferences.default_duration}
          onValueChange={(value) =>
            setPreferences((current) => ({ ...current, default_duration: value }))
          }
        >
          <SelectTrigger id="meetings-duration">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {durations.map((duration) => (
              <SelectItem key={duration} value={duration}>
                {duration} minutes
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="meetings-reminder">Reminder before start</Label>
        <Select
          value={preferences.reminder_minutes}
          onValueChange={(value) =>
            setPreferences((current) => ({ ...current, reminder_minutes: value }))
          }
        >
          <SelectTrigger id="meetings-reminder">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {reminders.map((reminder) => (
              <SelectItem key={reminder} value={reminder}>
                {reminder === "0" ? "At start time" : `${reminder} minutes before`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <ToggleRow
        id="meetings-record"
        label="Record meetings"
        description="Start recording automatically when a meeting begins."
        checked={preferences.auto_record}
        onCheckedChange={(checked) =>
          setPreferences((current) => ({ ...current, auto_record: checked }))
        }
      />
      <ToggleRow
        id="meetings-video"
        label="Join with video on"
        description="Enable your camera when joining a meeting."
        checked={preferences.join_with_video}
        onCheckedChange={(checked) =>
          setPreferences((current) => ({ ...current, join_with_video: checked }))
        }
      />
      <ToggleRow
        id="meetings-mute"
        label="Mute on join"
        description="Join meetings with your microphone muted."
        checked={preferences.mute_on_join}
        onCheckedChange={(checked) =>
          setPreferences((current) => ({ ...current, mute_on_join: checked }))
        }
      />
      <FormStatus
        error={
          mutation.isError
            ? mutation.error instanceof Error
              ? mutation.error.message
              : "Unable to save meeting preferences."
            : null
        }
        success={mutation.isSuccess ? "Meeting preferences saved." : null}
      />
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Saving…" : "Save meeting preferences"}
      </Button>
    </form>
  );
}
