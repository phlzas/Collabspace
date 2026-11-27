import { pretty } from "@/lib/api/services/workspace";

export interface TeamDetailData {
  readonly team: Record<string, unknown>;
  readonly members: Record<string, unknown>[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Shared normalization for GET /teams/{id} responses used by the directory modal and detail page. */
export function normalizeTeamDetail(data: unknown): TeamDetailData {
  const root = isRecord(data) ? data : {};
  const payload = isRecord(root.team) ? root.team : isRecord(root.data) ? root.data : root;
  const team = isRecord(payload.team) ? payload.team : payload;
  const membersValue = payload.members ?? team.members ?? payload.users;
  const members = Array.isArray(membersValue)
    ? membersValue.filter((member): member is Record<string, unknown> => isRecord(member))
    : [];
  return { team, members };
}

export function teamProjectNames(team: Record<string, unknown>): string[] {
  if (!Array.isArray(team.projects)) return [];
  return team.projects
    .map((project) => (isRecord(project) ? pretty(project.name) : pretty(project)))
    .filter((name) => name !== "—");
}
