import { NextResponse } from "next/server";
import { upstreamUrl } from "@/lib/api/config";
import { parseEnvelope } from "@/lib/api/envelope";
import { anonymousSession, getAuthCookies, parseUserFromUnknown } from "@/lib/auth/session";
import type { SessionPayload } from "@/types/api";

export async function GET() {
  const { token } = await getAuthCookies();
  if (token === null) {
    return NextResponse.json({ success: true, message: "No active session", data: anonymousSession() });
  }

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl("/auth/me"), {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch (cause) {
    if (cause instanceof TypeError) {
      return NextResponse.json({ success: true, message: "Session unavailable", data: anonymousSession() });
    }
    throw cause;
  }

  let payload: unknown = null;
  try {
    payload = await upstream.json();
  } catch (cause) {
    if (!(cause instanceof SyntaxError)) throw cause;
  }

  let envelope;
  try {
    envelope = parseEnvelope<unknown>(payload);
  } catch {
    return NextResponse.json({ success: true, message: "Session unavailable", data: anonymousSession() });
  }

  if (!upstream.ok || !envelope.success) {
    return NextResponse.json({ success: true, message: "Session expired", data: anonymousSession() });
  }

  const user = parseUserFromUnknown(envelope.data);
  const session: SessionPayload =
    user === null
      ? { authenticated: true, user: null, role: null }
      : { authenticated: true, user, role: user.role };

  return NextResponse.json({ success: true, message: "Session active", data: session });
}
