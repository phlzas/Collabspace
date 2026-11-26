import type { PermissionAction } from "@/lib/auth/permissions";

export const sectionKeys = [
  "profile",
  "password",
  "notifications",
  "workspace",
  "meetings",
  "chat",
  "users",
  "ai",
  "audit",
] as const;

export type SectionKey = (typeof sectionKeys)[number];

export interface SectionConfig {
  readonly title: string;
  readonly description: string;
  readonly gate?: PermissionAction;
}

export const sections: Readonly<Record<SectionKey, SectionConfig>> = {
  profile: {
    title: "Profile",
    description: "Update the details other workspace members see.",
  },
  password: {
    title: "Password",
    description: "Change the password used to sign in to Collabspace.",
  },
  notifications: {
    title: "Notifications",
    description: "Choose which events reach you and through which channel.",
  },
  workspace: {
    title: "Workspace settings",
    description: "Configure workspace identity, visibility, and membership defaults.",
  },
  meetings: {
    title: "Meeting preferences",
    description: "Set defaults for every meeting you create or join.",
  },
  chat: {
    title: "Chat preferences",
    description: "Control how messages are composed and displayed.",
  },
  users: {
    title: "User management",
    description: "Review workspace members and invite new ones.",
    gate: "user:manage",
  },
  ai: {
    title: "AI settings",
    description: "Select the provider, model, and sampling defaults for AI features.",
    gate: "workspace:manage",
  },
  audit: {
    title: "Audit log",
    description: "Review recorded workspace activity and its actors.",
    gate: "report:view",
  },
};

export function isSectionKey(value: string): value is SectionKey {
  return (sectionKeys as readonly string[]).includes(value);
}
