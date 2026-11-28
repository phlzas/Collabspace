import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { TOKEN_COOKIE } from "@/lib/api/config";
import type { SessionPayload } from "@/types/api";
import { verifySessionToken } from "./verify-session";

export { parseUserFromUnknown } from "./user";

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

export const getServerSessionVerification = cache(async () =>
  verifySessionToken((await getAuthCookies()).token),
);

export const getServerSession = cache(async (): Promise<SessionPayload> => {
  const verification = await getServerSessionVerification();
  return verification.status === "valid" ? verification.session : anonymousSession();
});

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
