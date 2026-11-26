import type { Role } from "@/types/entities";

export const ROLES: readonly Role[] = ["Administrator", "Project Manager", "Team Member"];

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  Administrator: "Administrator",
  "Project Manager": "Project Manager",
  "Team Member": "Team Member",
};

export function isRole(value: unknown): value is Role {
  return ROLES.some((role) => role === value);
}

/** Exact normalized aliases accepted from trusted upstream payloads. */
const ROLE_ALIASES: Readonly<Record<string, Role>> = {
  administrator: "Administrator",
  admin: "Administrator",
  "project manager": "Project Manager",
  manager: "Project Manager",
  "team member": "Team Member",
  member: "Team Member",
  team: "Team Member",
};

/** Tolerates casing/whitespace only; never matches a substring of a role name. */
export function parseRole(value: string | undefined): Role | null {
  if (value === undefined) return null;
  return ROLE_ALIASES[value.trim().toLowerCase()] ?? null;
}

export interface RouteGate {
  readonly prefix: string;
  readonly roles: readonly Role[];
}

/** Ordered, most specific first. A matching gate restricts the route. */
export const ROLE_GATES: readonly RouteGate[] = [
  { prefix: "/settings/users", roles: ["Administrator"] },
  { prefix: "/settings/ai", roles: ["Administrator"] },
  { prefix: "/settings/audit", roles: ["Administrator", "Project Manager"] },
  { prefix: "/settings/workspace", roles: ["Administrator"] },
  { prefix: "/settings/team", roles: ["Administrator", "Project Manager"] },
  { prefix: "/reports", roles: ["Administrator", "Project Manager"] },
  { prefix: "/meetings", roles: ["Administrator", "Project Manager", "Team Member"] },
];

export interface RouteAccess {
  readonly allowed: boolean;
  readonly requiredRoles: readonly Role[] | null;
}

function matchesPath(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** Pure route gate resolver, shared by middleware and its unit tests. */
export function resolveRouteAccess(pathname: string, role: Role | null): RouteAccess {
  const gate = ROLE_GATES.find((entry) => matchesPath(pathname, entry.prefix));
  if (gate === undefined) return { allowed: true, requiredRoles: null };
  return {
    allowed: role !== null && gate.roles.includes(role),
    requiredRoles: gate.roles,
  };
}

export function isProtectedPath(pathname: string): boolean {
  if (pathname === "/login" || pathname === "/signup") return false;
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/")) return false;
  if (pathname.includes(".")) return false;
  return true;
}
