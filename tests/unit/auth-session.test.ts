import { describe, expect, it } from "vitest";
import { parseUserFromUnknown } from "@/lib/auth/session";

describe("parseUserFromUnknown", () => {
  it("accepts a team member profile with a null avatar URL", () => {
    expect(parseUserFromUnknown({
      id: 42,
      name: "Test Member",
      email: "member@example.test",
      avatar_url: null,
      roles: [{ name: "Team Member" }],
    })).toEqual({
      id: "42",
      name: "Test Member",
      email: "member@example.test",
      role: "Team Member",
    });
  });
});
