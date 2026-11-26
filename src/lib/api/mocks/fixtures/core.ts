import type { ApiEnvelope } from "@/types/api";
import type {
  FileItem,
  Meeting,
  Message,
  Notification,
  Project,
  Task,
  Team,
  User,
} from "@/types/entities";

export function envelope<T>(data: T, message = "OK"): ApiEnvelope<T> {
  return { success: true, message, data };
}

export const mockUser: User = {
  id: "usr-001",
  name: "Aban Oubtalaat",
  email: "abanoubtalaat555@gmail.com",
  role: "Administrator",
  isProjectCreator: true,
};

export const mockProjects: readonly Project[] = [
  {
    id: "prj-001",
    name: "Collabspace Launch",
    description: "Coordinate the competition build",
    status: "active",
    ownerId: mockUser.id,
    startDate: "2026-11-01",
    dueDate: "2026-11-30",
  },
  {
    id: "prj-002",
    name: "Mobile Experience",
    description: "Responsive screens and navigation",
    status: "planning",
    ownerId: mockUser.id,
  },
];

export const mockTasks: readonly Task[] = [
  {
    id: "tsk-001",
    title: "Implement authentication",
    status: "done",
    priority: "high",
    projectId: "prj-001",
    assigneeId: mockUser.id,
    createdBy: mockUser.id,
  },
  {
    id: "tsk-002",
    title: "Build project overview",
    status: "in_progress",
    priority: "medium",
    projectId: "prj-001",
    createdBy: mockUser.id,
  },
];

export const mockNotification: Notification = {
  id: "ntf-001",
  title: "Task assigned to you",
  body: "Implement authentication",
  type: "info",
  read: false,
  userId: mockUser.id,
  link: "/tasks/tsk-001",
  createdAt: "2026-11-23T09:00:00.000Z",
};

export const mockNotifications: readonly Notification[] = [
  mockNotification,
  {
    id: "ntf-002",
    title: "Meeting starts soon",
    body: "Sprint planning",
    type: "warning",
    read: true,
    userId: mockUser.id,
    link: "/meetings",
    createdAt: "2026-11-22T15:30:00.000Z",
  },
];

export const mockTeams: readonly Team[] = [
  {
    id: "team-001",
    name: "Launch Crew",
    description: "Core delivery team",
    leadId: mockUser.id,
    memberIds: [mockUser.id],
  },
];

export const mockMeetings: readonly Meeting[] = [
  {
    id: "mtg-001",
    title: "Sprint planning",
    description: "Plan the next iteration",
    projectId: "prj-001",
    organizerId: mockUser.id,
    attendeeIds: [mockUser.id],
    startsAt: "2026-11-26T10:00:00.000Z",
    endsAt: "2026-11-26T11:00:00.000Z",
    location: "Online",
  },
];

export const mockFiles: readonly FileItem[] = [
  {
    id: "fil-001",
    name: "project-brief.pdf",
    mimeType: "application/pdf",
    size: 2048,
    url: "/files/project-brief.pdf",
    uploadedBy: mockUser.id,
    projectId: "prj-001",
    createdAt: "2026-11-24T12:00:00.000Z",
  },
];

export const mockMessages: readonly Message[] = [
  {
    id: "msg-001",
    body: "Kickoff notes are ready.",
    authorId: mockUser.id,
    channelId: "prj-001",
    createdAt: "2026-11-25T08:30:00.000Z",
  },
];

const fixtures: Readonly<Record<string, unknown>> = {
  session: envelope({ authenticated: true, user: mockUser, role: mockUser.role }),
  projects: envelope(mockProjects),
  tasks: envelope(mockTasks),
  notifications: envelope(mockNotifications),
  "notifications-mark-read": envelope({ ...mockNotification, read: true }),
  "notifications-mark-all": envelope({ updated: mockNotifications.length }),
  dashboard: envelope({
    projects: mockProjects.length,
    tasks: mockTasks.length,
    notifications: mockNotifications.length,
  }),
  files: envelope(mockFiles),
  teams: envelope(mockTeams),
  meetings: envelope(mockMeetings),
  messages: envelope(mockMessages),
  default: envelope([]),
};

/** Returns the fixture envelope for a mock key, or undefined when unmocked. */
export function getFixture(key: string): unknown {
  const normalized =
    key
      .replace(/^\/api\/gateway\//u, "")
      .replace(/^\/gateway\//u, "")
      .split(/[/?]/u)[0] ?? key;
  return fixtures[normalized];
}
