import { NextResponse, type NextRequest } from "next/server";
import { API_BASE_URL, API_PREFIX, ROLE_COOKIE, TOKEN_COOKIE } from "@/lib/api/config";
import type { HttpMethod } from "@/types/api";

export interface ForwardRequestInput {
  readonly path: readonly string[];
  readonly search: string;
  readonly token: string | null;
  readonly contentType: string | null;
  readonly accept: string | null;
  readonly body: string | FormData | undefined;
}

export interface ForwardRequest {
  readonly url: string;
  readonly headers: Headers;
  readonly body: string | FormData | undefined;
}

/** Pure gateway builder: the only place a Bearer header is created. */
export function buildForwardRequest(input: ForwardRequestInput): ForwardRequest {
  const segments = input.path.map((segment) => encodeURIComponent(segment)).join("/");
  const url = `${API_BASE_URL.replace(/\/$/u, "")}${API_PREFIX}/${segments}${input.search}`;

  const headers = new Headers();
  headers.set("Accept", input.accept ?? "application/json");

  const isMultipart = input.contentType?.includes("multipart/form-data") === true;
  if (!isMultipart && input.contentType !== null) {
    headers.set("Content-Type", input.contentType);
  }

  if (input.token !== null && input.token.length > 0) {
    headers.set("Authorization", `Bearer ${input.token}`);
  }

  return { url, headers, body: input.body };
}

interface RouteContext {
  readonly params: Promise<{ readonly path: readonly string[] }>;
}

async function forward(request: NextRequest, context: RouteContext, method: HttpMethod) {
  const { path } = await context.params;
  const route = path.join("/");
  const isPublicAuthPath =
    route === "auth/register" ||
    route === "auth/social/google/redirect" ||
    route === "auth/forgot-password" ||
    route === "auth/verify-reset-otp" ||
    route === "auth/reset-password";

  const token = request.cookies.get(TOKEN_COOKIE)?.value ?? null;
  if (!isPublicAuthPath && (token === null || token.length === 0)) {
    const response = new NextResponse(
      JSON.stringify({ success: false, message: "Unauthorized", data: null }),
      { status: 401, headers: { "Content-Type": "application/json" } },
    );
    response.cookies.delete(TOKEN_COOKIE);
    response.cookies.delete(ROLE_COOKIE);
    return response;
  }

  const contentType = request.headers.get("content-type");
  const isMultipart = contentType?.includes("multipart/form-data") === true;

  let body: string | FormData | undefined;
  if (method !== "GET" && method !== "DELETE") {
    body = isMultipart ? await request.formData() : await request.text();
  }

  const forwardRequest = buildForwardRequest({
    path,
    search: request.nextUrl.search,
    token,
    contentType,
    accept: request.headers.get("accept"),
    body,
  });

  let upstream: Response;
  try {
    upstream = await fetch(forwardRequest.url, {
      method,
      headers: forwardRequest.headers,
      ...(forwardRequest.body === undefined ? {} : { body: forwardRequest.body }),
      cache: "no-store",
    });
  } catch (cause) {
    if (cause instanceof TypeError) {
      return NextResponse.json(
        { success: false, message: "Upstream service unavailable", data: null },
        { status: 502 },
      );
    }
    throw cause;
  }

  const responseHeaders = new Headers();
  responseHeaders.set("Content-Type", upstream.headers.get("content-type") ?? "application/json");
  const response = new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
  if (!isPublicAuthPath && upstream.status === 401) {
    response.cookies.delete(TOKEN_COOKIE);
    response.cookies.delete(ROLE_COOKIE);
  }
  return response;
}

export function GET(request: NextRequest, context: RouteContext) {
  return forward(request, context, "GET");
}

export function POST(request: NextRequest, context: RouteContext) {
  return forward(request, context, "POST");
}

export function PUT(request: NextRequest, context: RouteContext) {
  return forward(request, context, "PUT");
}

export function PATCH(request: NextRequest, context: RouteContext) {
  return forward(request, context, "PATCH");
}

export function DELETE(request: NextRequest, context: RouteContext) {
  return forward(request, context, "DELETE");
}
