/** Boundary helpers for the untyped settings payloads returned by the gateway. */

export function asRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

export function readString(
  source: Record<string, unknown>,
  key: string,
  fallback = "",
): string {
  const value = source[key];
  return typeof value === "string" ? value : fallback;
}

export function readBoolean(
  source: Record<string, unknown>,
  key: string,
  fallback = false,
): boolean {
  const value = source[key];
  return typeof value === "boolean" ? value : fallback;
}

export function readNumber(
  source: Record<string, unknown>,
  key: string,
  fallback = 0,
): number {
  const value = source[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export interface SettingEntry {
  readonly key: string;
  readonly value: string;
}

export function readSettingEntries(value: unknown): SettingEntry[] {
  const list = asRecord(value)["settings"];
  if (!Array.isArray(list)) return [];
  const entries: SettingEntry[] = [];
  for (const item of list) {
    const entry = asRecord(item);
    const key = readString(entry, "key");
    if (key.length > 0) entries.push({ key, value: readString(entry, "value") });
  }
  return entries;
}

export function settingValue(
  entries: readonly SettingEntry[],
  key: string,
  fallback: string,
): string {
  return entries.find((entry) => entry.key === key)?.value ?? fallback;
}
