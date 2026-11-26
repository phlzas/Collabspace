/** Files feature wire shapes, normalized from the REST API envelope. */

export interface FileRow {
  readonly id: string;
  readonly name: string;
  readonly mimeType: string;
  readonly size: number;
  readonly uploader: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly createdAt: string;
  readonly url: string;
}

export interface FileDetail extends FileRow {
  readonly description: string;
  readonly taskId: string;
  readonly updatedAt: string;
}

export function normalizeFile(row: Record<string, unknown>): FileRow {
  const size = Number(row.size ?? row.file_size ?? 0);
  const projectValue = row.project;
  const nestedProjectName =
    projectValue !== null && typeof projectValue === "object"
      ? String((projectValue as Record<string, unknown>).name ?? "")
      : "";
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? row.filename ?? row.original_name ?? "Untitled file"),
    mimeType: String(row.mime_type ?? row.mimeType ?? ""),
    size: Number.isFinite(size) && size > 0 ? size : 0,
    uploader: String(row.uploader_name ?? row.uploaded_by_name ?? row.uploaded_by ?? "Team member"),
    projectId: String(row.project_id ?? row.projectId ?? ""),
    projectName: String(row.project_name ?? nestedProjectName ?? ""),
    createdAt: String(row.created_at ?? row.createdAt ?? ""),
    url: String(row.url ?? row.file_url ?? ""),
  };
}

export function normalizeDetail(row: Record<string, unknown>): FileDetail {
  const base = normalizeFile(row);
  return {
    ...base,
    description: String(row.description ?? ""),
    taskId: String(row.task_id ?? row.taskId ?? ""),
    updatedAt: String(row.updated_at ?? row.updatedAt ?? ""),
  };
}

export function formatSize(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "—";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDate(value: string): string {
  if (!value) return "Recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export function fileIconKind(mime: string): "image" | "video" | "audio" | "archive" | "document" {
  if (mime.includes("image")) return "image";
  if (mime.includes("video")) return "video";
  if (mime.includes("audio")) return "audio";
  if (mime.includes("zip") || mime.includes("compressed")) return "archive";
  return "document";
}

export function extractDownloadUrl(value: unknown): string {
  if (typeof value === "string" && value.length > 0) return value;
  if (value && typeof value === "object") {
    const row = value as Record<string, unknown>;
    const candidate = row.url ?? row.download_url ?? row.downloadUrl ?? row.href;
    if (typeof candidate === "string" && candidate.length > 0) return candidate;
  }
  return "";
}
