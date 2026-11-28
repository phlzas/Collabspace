import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/api/config";
import { decideRouteAccess } from "@/lib/auth/route-access";
import { verifySessionToken } from "@/lib/auth/verify-session";

/** Exported for unit tests; keeps the redirect contract explicit. */
export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(TOKEN_COOKIE)?.value ?? "";
  const session = await verifySessionToken(token);

  const protocol = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  const decision = decideRouteAccess({ pathname, search, baseUrl: `${protocol}://${host}`, session });
  if (decision.kind === "redirect") {
    return NextResponse.redirect(decision.url);
  }

  const headers = new Headers(request.headers);
  headers.set("x-collabspace-path", `${pathname}${search}`);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
