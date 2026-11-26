"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { FormSkeleton } from "./form-skeleton";
import { FormStatus } from "./form-status";
import { asRecord, readBoolean, readString } from "./parse";
import { ToggleRow } from "./toggle-row";
import { useSettingsSection } from "./use-settings-section";

interface ChatPreferences {
  readonly enter_to_send: boolean;
  readonly show_read_receipts: boolean;
  readonly message_notifications: boolean;
  readonly compact_layout: boolean;
  readonly signature: string;
}

const defaults: ChatPreferences = {
  enter_to_send: true,
  show_read_receipts: true,
  message_notifications: true,
  compact_layout: false,
  signature: "",
};

export function ChatForm() {
  const { query, mutation } = useSettingsSection("chat");
  const [preferences, setPreferences] = useState<ChatPreferences>(defaults);

  useEffect(() => {
    const data = asRecord(query.data);
    setPreferences({
      enter_to_send: readBoolean(data, "enter_to_send", defaults.enter_to_send),
      show_read_receipts: readBoolean(data, "show_read_receipts", defaults.show_read_receipts),
      message_notifications: readBoolean(
        data,
        "message_notifications",
        defaults.message_notifications,
      ),
      compact_layout: readBoolean(data, "compact_layout", defaults.compact_layout),
      signature: readString(data, "signature"),
    });
  }, [query.data]);

  if (query.isPending) return <FormSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        title="Chat preferences unavailable"
        message={
          query.error instanceof Error
            ? query.error.message
            : "Chat preferences could not be loaded. Try again."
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
      onSuccess: () => toast.success("Chat preferences saved"),
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <ToggleRow
        id="chat-enter-to-send"
        label="Enter sends messages"
        description="Press Enter to send and Shift+Enter for a new line."
        checked={preferences.enter_to_send}
        onCheckedChange={(checked) =>
          setPreferences((current) => ({ ...current, enter_to_send: checked }))
        }
      />
      <ToggleRow
        id="chat-read-receipts"
        label="Show read receipts"
        description="Let others see when you have read their messages."
        checked={preferences.show_read_receipts}
        onCheckedChange={(checked) =>
          setPreferences((current) => ({ ...current, show_read_receipts: checked }))
        }
      />
      <ToggleRow
        id="chat-notifications"
        label="Message notifications"
        description="Notify me about new messages when I am away."
        checked={preferences.message_notifications}
        onCheckedChange={(checked) =>
          setPreferences((current) => ({ ...current, message_notifications: checked }))
        }
      />
      <ToggleRow
        id="chat-compact"
        label="Compact layout"
        description="Show more messages on screen with tighter spacing."
        checked={preferences.compact_layout}
        onCheckedChange={(checked) =>
          setPreferences((current) => ({ ...current, compact_layout: checked }))
        }
      />
      <label className="grid gap-2">
        Message signature
        <Input
          value={preferences.signature}
          onChange={(event) =>
            setPreferences((current) => ({ ...current, signature: event.target.value }))
          }
          placeholder="Added to messages you send"
        />
      </label>
      <FormStatus
        error={
          mutation.isError
            ? mutation.error instanceof Error
              ? mutation.error.message
              : "Unable to save chat preferences."
            : null
        }
        success={mutation.isSuccess ? "Chat preferences saved." : null}
      />
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Saving…" : "Save chat preferences"}
      </Button>
    </form>
  );
}
