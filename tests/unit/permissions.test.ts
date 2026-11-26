import { describe, expect, it } from "vitest";
import { permissions } from "@/lib/auth/permissions";
import type { User } from "@/types/entities";

const member: User = { id: "4", name: "Alex", email: "alex@example.com", role: "Team Member" };
const admin: User = { ...member, role: "Administrator" };

describe("workspace permissions", () => {
  it("limits user management to administrators", () => {
    expect(permissions.can(member, "user:manage")).toBe(false);
    expect(permissions.can(admin, "user:manage")).toBe(true);
  });

  it("allows message edits only to the author", () => {
    expect(permissions.can(member, "message:edit", { authorId: "4" })).toBe(true);
    expect(permissions.can(member, "message:edit", { authorId: "9" })).toBe(false);
  });
});
