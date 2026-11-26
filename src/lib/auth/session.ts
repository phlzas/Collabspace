import { cookies } from "next/headers";
import { z } from "zod";
import { TOKEN_COOKIE } from "@/lib/api/config";
import type { SessionPayload } from "@/types/api";
import type { User } from "@/types/entities";
import { parseRole } from "./roles";

export interface AuthCookies {
  readonly token: string | null;
}

export async function getAuthCookies(): Promise<AuthCookies> {
  const store = await cookies();
  return { token: store.get(TOKEN_COOKIE)?.value ?? null };
}

export function anonymousSession(): SessionPayload {
  return { authenticated: false, user: null, role: null };
}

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

export function authCookieOptions(remember: boolean) {
  return {
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: remember ? 60 * 60 * 24 * 30 : 60 * 60 * 8,
  };
}

export function roleCookieOptions(remember: boolean) {
  return {
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: remember ? 60 * 60 * 24 * 30 : 60 * 60 * 8,
  };
}
