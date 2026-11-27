/** Meetings feature wire shapes, normalized from the REST API envelope. */

export interface MeetingRow {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly participants: readonly string[];
  readonly attendance: readonly MeetingAttendance[];
  readonly transcript: string;
  readonly summary: string;
  readonly organizer: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly meetingLink: string;
}

export interface MeetingAttendance {
  readonly userId: string;
  readonly attended: boolean;
}

export function normalizeMeeting(row: Record<string, unknown>): MeetingRow {
  const rawAttendance = row.attendance ?? row.attendees ?? [];
  const attendance: MeetingAttendance[] = Array.isArray(rawAttendance)
    ? rawAttendance
        .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
        .map((item) => ({
          userId: String(item.user_id ?? item.userId ?? item.id ?? ""),
          attended: item.attended === true || item.attended === "1" || item.attended === 1,
        }))
        .filter((item) => item.userId.length > 0)
    : [];

  const rawParticipants = row.participants ?? row.attendee_ids ?? row.attendees ?? [];
  const participants = Array.isArray(rawParticipants)
    ? rawParticipants
        .map((item) =>
          typeof item === "object" && item !== null
            ? String((item as Record<string, unknown>).user_id ?? (item as Record<string, unknown>).id ?? "")
            : String(item),
        )
        .filter((value) => value.length > 0)
    : [];

  const date = String(row.meeting_date ?? "");
  const startTime = String(row.start_time ?? "");
  const endTime = String(row.end_time ?? "");
  const startsAt = String(row.starts_at ?? row.startsAt ?? (date && startTime ? `${date}T${startTime}` : date));
  const endsAt = String(row.ends_at ?? row.endsAt ?? (date && endTime ? `${date}T${endTime}` : ""));
  const projectValue = row.project;
  const project = projectValue !== null && typeof projectValue === "object" ? projectValue as Record<string, unknown> : {};
  return {
    id: String(row.id ?? ""),
    title: String(row.title ?? row.name ?? "Untitled meeting"),
    description: String(row.description ?? row.notes ?? ""),
    startsAt,
    endsAt,
    participants,
    attendance,
    transcript: String(row.transcript ?? ""),
    summary: String(row.summary ?? row.ai_summary ?? row.generated_summary ?? ""),
    organizer: String(row.organizer_name ?? row.organizer ?? ""),
    projectId: String(row.project_id ?? project.id ?? ""),
    projectName: String(row.project_name ?? project.name ?? ""),
    meetingLink: String(row.meeting_link ?? row.meeting_url ?? row.join_url ?? ""),
  };
}

/** Build a valid ISO timestamp from a date and HH:mm time without 24:00 overflow. */
export function toStartsAt(date: string, time: string): string {
  const match = /^(\d{2}):(\d{2})$/u.exec(time);
  if (!date || !match) return "";
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return "";
  const parsed = new Date(`${date}T${time}:00`);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
}

/** Add one hour to a start timestamp, rolling over midnight correctly. */
export function addHour(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  date.setHours(date.getHours() + 1);
  return date.toISOString();
}
