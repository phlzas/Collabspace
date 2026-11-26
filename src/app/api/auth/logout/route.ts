import { NextResponse } from "next/server";
import { ROLE_COOKIE, TOKEN_COOKIE } from "@/lib/api/config";

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: "Signed out",
    data: null,
  });
  response.cookies.delete(TOKEN_COOKIE);
  response.cookies.delete(ROLE_COOKIE);
  return response;
}
