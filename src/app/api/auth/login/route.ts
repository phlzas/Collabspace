import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { ROLE_COOKIE, TOKEN_COOKIE, upstreamUrl } from "@/lib/api/config";
import { parseEnvelope } from "@/lib/api/envelope";
import { authCookieOptions, parseUserFromUnknown, roleCookieOptions } from "@/lib/auth/session";
import type { LoginCredentials, LoginResult } from "@/types/api";

const credentialsSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
  remember: z.boolean().optional(),
});

const loginDataSchema = z.object({
  token: z.string().min(1),
  user: z.unknown(),
});

function failure(message: string, status: number, errors?: readonly { field: string; message: string }[]) {
  return NextResponse.json(
    {
      success: false,
      message,
      data: null,
      ...(errors === undefined ? {} : { errors }),
    },
    { status },
  );
}

export async function POST(request: NextRequest) {
  let credentials: LoginCredentials;
  try {
    const parsed = credentialsSchema.parse(await request.json());
    credentials = {
      email: parsed.email,
      password: parsed.password,
      ...(parsed.remember === undefined ? {} : { remember: parsed.remember }),
    };
  } catch (cause) {
    if (cause instanceof z.ZodError || cause instanceof SyntaxError) {
      return failure("Invalid sign-in payload", 400, [
        { field: "body", message: "email and password are required" },
      ]);
    }
    throw cause;
  }

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl("/auth/login"), {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
      cache: "no-store",
    });
  } catch (cause) {
    if (cause instanceof TypeError) return failure("Authentication service unavailable", 502);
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
    return failure("Unexpected authentication response", 502);
  }

  if (!upstream.ok || !envelope.success) {
    return failure(envelope.message || "Sign-in failed", upstream.ok ? 401 : upstream.status, envelope.errors);
  }

  let loginData: LoginResult;
  try {
    const parsed = loginDataSchema.parse(envelope.data);
    const user = parseUserFromUnknown(parsed.user);
    if (user === null) return failure("Unexpected user payload", 502);
    loginData = { token: parsed.token, user };
  } catch (cause) {
    if (cause instanceof z.ZodError) return failure("Unexpected authentication response", 502);
    throw cause;
  }

  const response = NextResponse.json({
    success: true,
    message: "Signed in",
    data: loginData.user,
  });
  const remember = credentials.remember === true;
  response.cookies.set(TOKEN_COOKIE, loginData.token, authCookieOptions(remember));
  response.cookies.set(ROLE_COOKIE, loginData.user.role, roleCookieOptions(remember));
  return response;
}
