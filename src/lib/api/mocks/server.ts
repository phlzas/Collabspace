import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { getFixture } from "./fixtures/core";

function gatewayResolver({ request }: { request: Request }) {
  const pathname = new URL(request.url).pathname;
  const fixture = getFixture(pathname) ?? getFixture("default");
  return HttpResponse.json(
    fixture ?? { success: false, message: "No fixture configured", data: null },
  );
}

export const handlers = [
  http.all("/api/gateway/*", gatewayResolver),
  http.all("/gateway/*", gatewayResolver),
];

/** Node-side MSW server used by unit tests and local fixture runs. */
export const server = setupServer(...handlers);
