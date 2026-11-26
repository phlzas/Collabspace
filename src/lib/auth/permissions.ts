import type { User } from "@/types/entities";

export type PermissionAction =
  | "workspace:manage"
  | "user:manage"
  | "project:create"
  | "project:manage"
  | "task:assign"
  | "task:edit"
  | "team:manage"
  | "meeting:manage"
  | "report:view"
  | "message:edit"
  | "message:delete"
  | "notification:read";

export interface PermissionResource {
  readonly authorId?: string;
  readonly ownerId?: string;
  readonly assigneeId?: string;
  readonly projectId?: string;
}

function assertNever(value: never): never {
  throw new Error(`Unhandled permission action: ${String(value)}`);
}

/**
 * Single authorization decision point.
 * Team Lead and Project Creator are capability flags on User because the API
 * exposes only three role names.
 */
export const permissions = {
  can(
    user: User | null,
    action: PermissionAction,
    resource: PermissionResource = {},
  ): boolean {
    if (user === null) return false;

    switch (action) {
      case "workspace:manage":
      case "user:manage":
        return user.role === "Administrator";

      case "project:manage":
      case "report:view":
      case "meeting:manage":
        return user.role === "Administrator" || user.role === "Project Manager";

      case "team:manage":
      case "task:assign":
        return user.role === "Administrator" || user.isTeamLead === true;

      case "project:create":
        return (
          user.role === "Administrator" ||
          user.role === "Project Manager" ||
          user.isProjectCreator === true
        );

      case "task:edit":
        return (
          user.role === "Administrator" ||
          user.role === "Project Manager" ||
          resource.assigneeId === user.id
        );

      case "message:edit":
        return resource.authorId === user.id;

      case "message:delete":
        return resource.authorId === user.id || user.role === "Administrator";

      case "notification:read":
        return true;

      default:
        return assertNever(action);
    }
  },
} as const;
