/** Domain entities shared by every feature agent. Keep names and fields stable. */

export type Role = "Administrator" | "Project Manager" | "Team Member";

export type EntityId = string;

export interface User {
  readonly id: EntityId;
  readonly name: string;
  readonly email: string;
  readonly role: Role;
  readonly avatarUrl?: string;
  readonly isProjectCreator?: boolean;
  readonly isTeamLead?: boolean;
  readonly createdAt?: string;
}

export type ProjectStatus = "planning" | "active" | "on_hold" | "completed" | "archived";

export interface Project {
  readonly id: EntityId;
  readonly name: string;
  readonly description?: string;
  readonly status: ProjectStatus;
  readonly ownerId: EntityId;
  readonly teamId?: EntityId;
  readonly startDate?: string;
  readonly dueDate?: string;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}

export type TaskStatus = "todo" | "in_progress" | "in_review" | "done" | "blocked";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface Task {
  readonly id: EntityId;
  readonly title: string;
  readonly description?: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly projectId: EntityId;
  readonly assigneeId?: EntityId;
  readonly createdBy: EntityId;
  readonly dueDate?: string;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}

export interface Team {
  readonly id: EntityId;
  readonly name: string;
  readonly description?: string;
  readonly leadId?: EntityId;
  readonly memberIds: readonly EntityId[];
  readonly createdAt?: string;
}

export interface Meeting {
  readonly id: EntityId;
  readonly title: string;
  readonly description?: string;
  readonly projectId?: EntityId;
  readonly organizerId: EntityId;
  readonly attendeeIds: readonly EntityId[];
  readonly startsAt: string;
  readonly endsAt?: string;
  readonly location?: string;
  readonly notes?: string;
  readonly createdAt?: string;
}

export interface FileItem {
  readonly id: EntityId;
  readonly name: string;
  readonly mimeType: string;
  readonly size: number;
  readonly url: string;
  readonly uploadedBy: EntityId;
  readonly projectId?: EntityId;
  readonly taskId?: EntityId;
  readonly createdAt?: string;
}

export interface Message {
  readonly id: EntityId;
  readonly body: string;
  readonly authorId: EntityId;
  readonly channelId: EntityId;
  readonly attachmentIds?: readonly EntityId[];
  readonly editedAt?: string;
  readonly createdAt: string;
}

export interface Notification {
  readonly id: EntityId;
  readonly title: string;
  readonly body?: string;
  readonly type: "info" | "success" | "warning" | "error";
  readonly read: boolean;
  readonly userId: EntityId;
  readonly link?: string;
  readonly createdAt: string;
}

export interface Report {
  readonly id: EntityId;
  readonly title: string;
  readonly type: "project" | "task" | "team" | "meeting" | "custom";
  readonly projectId?: EntityId;
  readonly generatedBy: EntityId;
  readonly summary?: string;
  readonly data?: Readonly<Record<string, unknown>>;
  readonly createdAt: string;
}
