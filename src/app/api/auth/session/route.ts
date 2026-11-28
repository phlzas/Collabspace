import { NextResponse } from "next/server";
import { getAuthCookies } from "@/lib/auth/session";
import { verifySessionToken } from "@/lib/auth/verify-session";

function assertNever(value: never): never {
  throw new Error(`Unhandled session status: ${String(value)}`);
}

export async function GET() {
  const { token } = await getAuthCookies();
  const verification = await verifySessionToken(token);

  switch (verification.status) {
    case "anonymous":
      return NextResponse.json(
        { success: false, message: "No active session", data: null },
        { status: 401 },
      );
    case "invalid":
      return NextResponse.json(
        { success: false, message: "Session expired", data: null },
        { status: 401 },
      );
    case "unavailable":
      return NextResponse.json(
        { success: false, message: "Session unavailable", data: null },
        { status: 503 },
      );
    case "valid":
      return NextResponse.json({
        success: true,
        message: "Session active",
        data: verification.session,
      });
    default:
      return assertNever(verification);
  }
}
