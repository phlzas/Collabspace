"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { FormSkeleton } from "./form-skeleton";
import { FormStatus } from "./form-status";
import { readSettingEntries, settingValue } from "./parse";
import { useSettingsSection } from "./use-settings-section";

interface AiPreferences {
  readonly provider: string;
  readonly model: string;
  readonly temperature: string;
  readonly maxTokens: string;
}

const defaults: AiPreferences = {
  provider: "gemini",
  model: "gemini-1.5-flash",
  temperature: "0.7",
  maxTokens: "2048",
};

export function AiForm() {
  const { query, mutation } = useSettingsSection("ai");
  const [preferences, setPreferences] = useState<AiPreferences>(defaults);

  useEffect(() => {
    const entries = readSettingEntries(query.data);
    setPreferences({
      provider: settingValue(entries, "ai_provider", defaults.provider),
      model: settingValue(entries, "ai_model", defaults.model),
      temperature: settingValue(entries, "ai_temperature", defaults.temperature),
      maxTokens: settingValue(entries, "ai_max_tokens", defaults.maxTokens),
    });
  }, [query.data]);

  if (query.isPending) return <FormSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        title="AI settings unavailable"
        message={
          query.error instanceof Error
            ? query.error.message
            : "AI settings could not be loaded. Try again."
        }
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutation.mutate(
      {
        settings: [
          { key: "ai_provider", value: preferences.provider },
          { key: "ai_model", value: preferences.model },
          { key: "ai_temperature", value: preferences.temperature },
          { key: "ai_max_tokens", value: preferences.maxTokens },
        ],
      },
      { onSuccess: () => toast.success("AI settings saved") },
    );
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="grid gap-2">
        AI provider
        <Input
          value={preferences.provider}
          onChange={(event) =>
            setPreferences((current) => ({ ...current, provider: event.target.value }))
          }
          required
        />
      </label>
      <label className="grid gap-2">
        Model
        <Input
          value={preferences.model}
          onChange={(event) =>
            setPreferences((current) => ({ ...current, model: event.target.value }))
          }
          required
        />
      </label>
      <label className="grid gap-2">
        Temperature
        <Input
          type="number"
          min={0}
          max={1}
          step={0.1}
          value={preferences.temperature}
          onChange={(event) =>
            setPreferences((current) => ({ ...current, temperature: event.target.value }))
          }
          required
        />
      </label>
      <label className="grid gap-2">
        Maximum tokens
        <Input
          type="number"
          min={1}
          value={preferences.maxTokens}
          onChange={(event) =>
            setPreferences((current) => ({ ...current, maxTokens: event.target.value }))
          }
          required
        />
      </label>
      <FormStatus
        error={
          mutation.isError
            ? mutation.error instanceof Error
              ? mutation.error.message
              : "Unable to save AI settings."
            : null
        }
        success={mutation.isSuccess ? "AI settings saved." : null}
      />
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Saving…" : "Save AI settings"}
      </Button>
    </form>
  );
}
