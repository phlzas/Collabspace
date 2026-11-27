import { describe, expect, it } from "vitest";
import { parseEnvelope, unwrapEnvelope } from "@/lib/api/envelope";
import { ApiError } from "@/lib/api/errors";
import { toGatewayPath } from "@/lib/api/client";

describe("API envelope", () => {
  it("routes API requests through the local gateway handler", () => {
    expect(toGatewayPath("/projects?status=active")).toBe("/api/gateway/projects?status=active");
    expect(toGatewayPath("/api/v1/tasks/5")).toBe("/api/gateway/tasks/5");
  });

  it("unwraps successful data", () => {
    expect(unwrapEnvelope(parseEnvelope<{ id: number }>({ success: true, message: "ok", data: { id: 7 } }))).toEqual({ id: 7 });
  });

  it("keeps validation errors on unsuccessful envelopes", () => {
    const envelope = parseEnvelope<null>({ success: false, message: "Invalid input", data: null, errors: [{ field: "name", message: "Required" }] });
    expect(() => unwrapEnvelope(envelope)).toThrow(ApiError);
    try { unwrapEnvelope(envelope); } catch (error) { expect(error).toMatchObject({ message: "Invalid input", errors: [{ field: "name" }] }); }
  });

  it("normalizes upstream object-map validation errors", () => {
    const envelope = parseEnvelope<null>({ success: false, message: "Email or password is incorrect.", data: null, errors: { email: ["Email or password is incorrect."] } });
    expect(envelope.errors).toEqual([{ field: "email", message: "Email or password is incorrect." }]);
  });
});
