import { NextResponse } from "next/server";
import { TOKEN_COOKIE } from "@/lib/api/config";

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: "Signed out",
    data: null,
  });
  response.cookies.delete(TOKEN_COOKIE);
  return response;
}
