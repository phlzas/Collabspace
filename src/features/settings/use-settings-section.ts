"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { settingsService } from "@/lib/api/services/settings";

export function settingsQueryKey(section: string) {
  return ["collabspace", "settings", section] as const;
}

/** Read-only loader plus writer for one settings section. */
export function useSettingsSection(section: string) {
  const queryClient = useQueryClient();
  const queryKey = settingsQueryKey(section);

  const query = useQuery({
    queryKey,
    queryFn: () => settingsService.get(section),
  });

  const mutation = useMutation({
    mutationFn: (body: unknown) => settingsService.update(section, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  return { query, mutation, queryKey };
}
