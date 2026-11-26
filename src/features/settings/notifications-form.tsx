"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { FormSkeleton } from "./form-skeleton";
import { FormStatus } from "./form-status";
import { asRecord, readBoolean } from "./parse";
import { ToggleRow } from "./toggle-row";
import { useSettingsSection } from "./use-settings-section";

interface NotificationPreferences {
  readonly task_assigned: boolean;
  readonly task_due: boolean;
  readonly mentions: boolean;
  readonly meeting_reminders: boolean;
  readonly chat_messages: boolean;
  readonly weekly_digest: boolean;
}

const defaults: NotificationPreferences = {
  task_assigned: true,
  task_due: true,
  mentions: true,
  meeting_reminders: true,
  chat_messages: false,
  weekly_digest: false,
};

const options: ReadonlyArray<{
  readonly key: keyof NotificationPreferences;
  readonly label: string;
  readonly description: string;
}> = [
  { key: "task_assigned", label: "Task assignments", description: "When a task is assigned to you." },
  { key: "task_due", label: "Upcoming deadlines", description: "Before a task you own is due." },
  { key: "mentions", label: "Mentions", description: "When someone mentions you in a message." },
  { key: "meeting_reminders", label: "Meeting reminders", description: "Before a meeting you attend starts." },
  { key: "chat_messages", label: "Direct messages", description: "When a new direct message arrives." },
  { key: "weekly_digest", label: "Weekly digest", description: "A summary of workspace activity each week." },
];

export function NotificationsForm() {
  const { query, mutation } = useSettingsSection("notifications");
  const [preferences, setPreferences] = useState<NotificationPreferences>(defaults);

  useEffect(() => {
    const data = asRecord(query.data);
    setPreferences({
      task_assigned: readBoolean(data, "task_assigned", defaults.task_assigned),
      task_due: readBoolean(data, "task_due", defaults.task_due),
      mentions: readBoolean(data, "mentions", defaults.mentions),
      meeting_reminders: readBoolean(data, "meeting_reminders", defaults.meeting_reminders),
      chat_messages: readBoolean(data, "chat_messages", defaults.chat_messages),
      weekly_digest: readBoolean(data, "weekly_digest", defaults.weekly_digest),
    });
  }, [query.data]);

  if (query.isPending) return <FormSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        title="Notification preferences unavailable"
        message={
          query.error instanceof Error
            ? query.error.message
            : "Your preferences could not be loaded. Try again."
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
      onSuccess: () => toast.success("Notification preferences saved"),
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      {options.map((option) => (
        <ToggleRow
          key={option.key}
          id={`notifications-${option.key}`}
          label={option.label}
          description={option.description}
          checked={preferences[option.key]}
          onCheckedChange={(checked) =>
            setPreferences((current) => ({ ...current, [option.key]: checked }))
          }
        />
      ))}
      <FormStatus
        error={
          mutation.isError
            ? mutation.error instanceof Error
              ? mutation.error.message
              : "Unable to save notification preferences."
            : null
        }
        success={mutation.isSuccess ? "Notification preferences saved." : null}
      />
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Saving…" : "Save preferences"}
      </Button>
    </form>
  );
}
