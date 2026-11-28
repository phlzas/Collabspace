import { upstreamUrl } from "@/lib/api/config";
import { ApiError } from "@/lib/api/errors";
import { parseEnvelope } from "@/lib/api/envelope";
import type { SessionPayload } from "@/types/api";
import { parseVerifiedUserFromUnknown } from "./user";

export type SessionVerification =
  | { readonly status: "anonymous" }
  | { readonly status: "invalid" }
  | { readonly status: "unavailable" }
  | { readonly status: "valid"; readonly session: SessionPayload };

/**
 * Edge-safe session check. Uses only fetch and pure parsers so middleware can
 * import it without pulling in `next/headers` or React request caching.
 */
export async function verifySessionToken(
  token: string | null | undefined,
): Promise<SessionVerification> {
  if (token === null || token === undefined || token.length === 0) {
    return { status: "anonymous" };
  }

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl("/auth/me"), {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch (cause) {
    if (cause instanceof TypeError) return { status: "unavailable" };
    throw cause;
  }

  if (upstream.status === 401 || upstream.status === 403) return { status: "invalid" };

  let payload: unknown = null;
  try {
    payload = await upstream.json();
  } catch (cause) {
    if (cause instanceof SyntaxError) return { status: "unavailable" };
    throw cause;
  }

  let envelope;
  try {
    envelope = parseEnvelope<unknown>(payload);
  } catch (cause) {
    if (cause instanceof ApiError) return { status: "unavailable" };
    throw cause;
  }

  if (envelope.success === false) return { status: "invalid" };
  if (!upstream.ok) return { status: "unavailable" };

  const data: unknown = envelope.data;
  const userValue: unknown =
    typeof data === "object" && data !== null && "user" in data ? data.user : data;
  const user = parseVerifiedUserFromUnknown(userValue);
  if (user === null) return { status: "unavailable" };

  return { status: "valid", session: { authenticated: true, user, role: user.role } };
}
