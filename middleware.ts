import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE, upstreamUrl } from "@/lib/api/config";
import { ApiError } from "@/lib/api/errors";
import { parseEnvelope } from "@/lib/api/envelope";
import { isProtectedPath, parseRole, resolveRouteAccess } from "@/lib/auth/roles";
import type { Role } from "@/types/entities";

/** Role comes only from an upstream session verified with the bearer token. */
async function verifiedRole(token: string): Promise<Role | null> {
  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl("/auth/me"), {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch (cause) {
    if (cause instanceof TypeError) return null;
    throw cause;
  }
  if (!upstream.ok) return null;

  let payload: unknown = null;
  try {
    payload = await upstream.json();
  } catch (cause) {
    if (cause instanceof SyntaxError) return null;
    throw cause;
  }

  let envelope;
  try {
    envelope = parseEnvelope<unknown>(payload);
  } catch (cause) {
    if (cause instanceof ApiError) return null;
    throw cause;
  }
  if (!envelope.success) return null;

  const data: unknown = envelope.data;
  if (typeof data !== "object" || data === null) return null;
  const user: unknown = "user" in data ? data.user : data;
  if (typeof user !== "object" || user === null) return null;
  const roleValue: unknown = "role" in user ? user.role : undefined;
  return typeof roleValue === "string" ? parseRole(roleValue) : null;
}

/** Exported for unit tests; keeps the redirect contract explicit. */
export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(TOKEN_COOKIE)?.value;

  if (pathname === "/login" || pathname === "/signup") {
    if (token !== undefined && token.length > 0) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (!isProtectedPath(pathname)) return NextResponse.next();

  if (token === undefined || token.length === 0) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const gate = resolveRouteAccess(pathname, null);
  if (gate.requiredRoles !== null) {
    const role = await verifiedRole(token);
    if (!resolveRouteAccess(pathname, role).allowed) {
      const homeUrl = new URL("/", request.url);
      homeUrl.searchParams.set("error", "forbidden");
      return NextResponse.redirect(homeUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
