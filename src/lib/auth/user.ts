import { z } from "zod";
import type { Role, User } from "@/types/entities";
import { parseRole } from "./roles";

const userSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    name: z.string().default(""),
    email: z.string().default(""),
    role: z.string().default("Team Member").transform((value) => parseRole(value) ?? "Team Member"),
    avatar: z.string().nullable().optional(),
    avatar_url: z.string().nullable().optional(),
    is_project_creator: z.boolean().optional(),
    is_team_lead: z.boolean().optional(),
  })
  .transform((raw): User => ({
    id: raw.id,
    name: raw.name,
    email: raw.email,
    role: raw.role,
    ...(raw.avatar !== undefined && raw.avatar !== null
      ? { avatarUrl: raw.avatar }
      : raw.avatar_url !== undefined && raw.avatar_url !== null
        ? { avatarUrl: raw.avatar_url }
        : {}),
    ...(raw.is_project_creator === true ? { isProjectCreator: true } : {}),
    ...(raw.is_team_lead === true ? { isTeamLead: true } : {}),
  }));

/** Boundary parser for upstream user payloads. Returns null when unusable. */
export function parseUserFromUnknown(value: unknown): User | null {
  const result = userSchema.safeParse(value);
  return result.success ? result.data : null;
}

/**
 * Reads a role from either the normalized `role` field or the upstream
 * `roles: [{ name }]` collection. Only recognized roles are returned.
 */
export function extractRoleFromUnknown(value: unknown): Role | null {
  if (typeof value !== "object" || value === null) return null;

  if ("role" in value && typeof value.role === "string") {
    const role = parseRole(value.role);
    if (role !== null) return role;
  }

  if ("roles" in value) {
    const roles: readonly unknown[] = Array.isArray(value.roles) ? value.roles : [];
    for (const entry of roles) {
      if (typeof entry !== "object" || entry === null) continue;
      if (!("name" in entry) || typeof entry.name !== "string") continue;
      const role = parseRole(entry.name);
      if (role !== null) return role;
    }
  }

  return null;
}

/**
 * Verified boundary parser. Unlike `parseUserFromUnknown`, an absent or
 * unrecognized role is rejected instead of defaulting to Team Member.
 */
export function parseVerifiedUserFromUnknown(value: unknown): User | null {
  const role = extractRoleFromUnknown(value);
  if (role === null) return null;

  const user = parseUserFromUnknown(value);
  if (user === null) return null;

  return { ...user, role };
}
