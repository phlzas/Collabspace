/** Stable query-key factory shared by all feature agents. */

export const queryKeys = {
  all: ["collabspace"] as const,
  auth: {
    all: ["collabspace", "auth"] as const,
    session: () => ["collabspace", "auth", "session"] as const,
  },
  users: {
    all: ["collabspace", "users"] as const,
    list: () => ["collabspace", "users", "list"] as const,
    detail: (id: string) => ["collabspace", "users", "detail", id] as const,
  },
  projects: {
    all: ["collabspace", "projects"] as const,
    list: (filters?: Readonly<Record<string, string>>) =>
      ["collabspace", "projects", "list", filters ?? {}] as const,
    detail: (id: string) => ["collabspace", "projects", "detail", id] as const,
  },
  tasks: {
    all: ["collabspace", "tasks"] as const,
    list: (filters?: Readonly<Record<string, string>>) =>
      ["collabspace", "tasks", "list", filters ?? {}] as const,
    detail: (id: string) => ["collabspace", "tasks", "detail", id] as const,
  },
  teams: {
    all: ["collabspace", "teams"] as const,
    list: () => ["collabspace", "teams", "list"] as const,
    detail: (id: string) => ["collabspace", "teams", "detail", id] as const,
  },
  meetings: {
    all: ["collabspace", "meetings"] as const,
    list: () => ["collabspace", "meetings", "list"] as const,
    detail: (id: string) => ["collabspace", "meetings", "detail", id] as const,
  },
  files: {
    all: ["collabspace", "files"] as const,
    list: (scope?: string) => ["collabspace", "files", "list", scope ?? "all"] as const,
  },
  messages: {
    all: ["collabspace", "messages"] as const,
    list: (channelId: string) => ["collabspace", "messages", "list", channelId] as const,
  },
  notifications: {
    all: ["collabspace", "notifications"] as const,
    list: () => ["collabspace", "notifications", "list"] as const,
    unreadCount: () => ["collabspace", "notifications", "unread-count"] as const,
  },
  reports: {
    all: ["collabspace", "reports"] as const,
    list: () => ["collabspace", "reports", "list"] as const,
    detail: (id: string) => ["collabspace", "reports", "detail", id] as const,
  },
  search: {
    all: ["collabspace", "search"] as const,
    query: (term: string) => ["collabspace", "search", "query", term] as const,
  },
} as const;
