/** Chat feature wire shapes, normalized from the REST API envelope. */

export interface ChatMessage {
  readonly id: string;
  readonly body: string;
  readonly author: string;
  readonly authorId: string;
  readonly createdAt: string;
  readonly parentId: string | null;
  readonly editedAt: string | null;
}

export interface ChatProjectOption {
  readonly id: string;
  readonly name: string;
}

export function normalizeMessage(row: Record<string, unknown>): ChatMessage {
  const parent = row.parent_id ?? row.parentId ?? null;
  const edited = row.edited_at ?? row.editedAt ?? null;
  return {
    id: String(row.id ?? ""),
    body: String(row.body ?? row.message ?? ""),
    author: String(row.user_name ?? row.author_name ?? row.author ?? "Teammate"),
    authorId: String(row.user_id ?? row.author_id ?? row.authorId ?? ""),
    createdAt: String(row.created_at ?? row.createdAt ?? ""),
    parentId: parent === null || parent === undefined || parent === "" ? null : String(parent),
    editedAt: edited === null || edited === undefined || edited === "" ? null : String(edited),
  };
}

export function normalizeProject(row: Record<string, unknown>): ChatProjectOption {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? row.title ?? `Project ${String(row.id ?? "")}`),
  };
}
