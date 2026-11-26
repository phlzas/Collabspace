"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Check, ClipboardList, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/common/page-heading";
import { RecordsTable } from "@/components/common/records-table";
import { Textarea } from "@/components/ui/textarea";
import { meetingsService } from "@/lib/api/services/meetings";
import { records } from "@/lib/api/services/workspace";
import { normalizeMeeting, toStartsAt, type MeetingRow } from "./types";

interface MeetingForm {
  title: string;
  date: string;
  start: string;
  end: string;
  participants: string;
}

const EMPTY_FORM: MeetingForm = {
  title: "",
  date: "",
  start: "09:00",
  end: "10:00",
  participants: "",
};

function formatDateTime(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function parseParticipants(value: string): string[] {
  return value
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function MeetingsView() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<MeetingForm>(EMPTY_FORM);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attendanceDraft, setAttendanceDraft] = useState<Record<string, boolean>>({});
  const [transcript, setTranscript] = useState("");
  const [busy, setBusy] = useState(false);

  const meetingsQuery = useQuery({
    queryKey: ["meetings"],
    queryFn: () => meetingsService.list("time_filter=upcoming&per_page=50"),
  });

  const meetings = useMemo<MeetingRow[]>(() => {
    return records(meetingsQuery.data)
      .map(normalizeMeeting)
      .filter((meeting) => meeting.id.length > 0);
  }, [meetingsQuery.data]);

  const selected = useMemo(
    () => (selectedId ? meetings.find((meeting) => meeting.id === selectedId) ?? null : null),
    [meetings, selectedId],
  );

  useEffect(() => {
    if (!selected) return;
    const draft: Record<string, boolean> = {};
    for (const participant of selected.participants) {
      const existing = selected.attendance.find((entry) => entry.userId === participant);
      draft[participant] = existing ? existing.attended : false;
    }
    setAttendanceDraft(draft);
    setTranscript(selected.transcript);
  }, [selected]);

  const refresh = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: ["meetings"] });
  }, [qc]);

  const resetForm = useCallback(() => {
    setForm(EMPTY_FORM);
  }, []);

  const create = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      const startsAt = toStartsAt(form.date, form.start);
      const endsAt = toStartsAt(form.date, form.end);
      if (!startsAt || !endsAt) {
        toast.error("Enter a valid date and time.");
        return;
      }
      if (new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
        toast.error("End time must be after start time.");
        return;
      }
      const participants = parseParticipants(form.participants);
      if (participants.length === 0) {
        toast.error("Add at least one participant.");
        return;
      }
      setBusy(true);
      try {
        const payload = {
          title: form.title.trim(),
          starts_at: startsAt,
          ends_at: endsAt,
          participants,
        };
        await meetingsService.create(payload);
        toast.success("Meeting scheduled");
        resetForm();
        setOpen(false);
        await refresh();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to schedule meeting");
      } finally {
        setBusy(false);
      }
    },
    [form, refresh, resetForm],
  );

  const saveAttendance = useCallback(async () => {
    if (!selected) return;
    const attendance = Object.entries(attendanceDraft).map(([userId, attended]) => ({
      user_id: userId,
      attended,
    }));
    setBusy(true);
    try {
      await meetingsService.markAttendance(selected.id, attendance);
      toast.success("Attendance saved");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save attendance");
    } finally {
      setBusy(false);
    }
  }, [attendanceDraft, refresh, selected]);

  const generateSummary = useCallback(async () => {
    if (!selected || !transcript.trim()) {
      toast.error("Add a transcript before generating a summary.");
      return;
    }
    setBusy(true);
    try {
      await meetingsService.generateSummary(selected.id, transcript.trim());
      toast.success("Summary generated");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not generate summary");
    } finally {
      setBusy(false);
    }
  }, [refresh, selected, transcript]);

  const tableRows = useMemo(
    () =>
      meetings.map((meeting) => ({
        id: meeting.id,
        title: meeting.title,
        starts_at: formatDateTime(meeting.startsAt),
        participants: meeting.participants.length,
        summary: meeting.summary ? "Available" : "—",
      })),
    [meetings],
  );

  return (
    <>
      <PageHeading
        eyebrow="TEAM CALENDAR"
        title="Meetings"
        description="Schedule time to align, share decisions, and move work forward."
        action={
          <button className="button-primary" onClick={() => setOpen(true)}>
            <Plus size={17} /> Schedule meeting
          </button>
        }
      />
      <div className="calendar-banner">
        <span><CalendarDays size={20} /></span>
        <div>
          <b>Your upcoming conversations</b>
          <small>Meeting notes and AI summaries stay connected to your projects.</small>
        </div>
        <span className="calendar-date">
          {new Intl.DateTimeFormat("en", { weekday: "short", month: "long", day: "numeric" }).format(new Date())}
        </span>
      </div>

      <section className="panel">
        <RecordsTable
          rows={tableRows}
          loading={meetingsQuery.isLoading}
          empty="No upcoming meetings. Schedule one when your team is ready."
        />
        {meetingsQuery.isError && (
          <div className="error-panel">
            <h3>Unable to load meetings</h3>
            <p>Check your connection and try again.</p>
            <button className="button-secondary" onClick={() => void refresh()}>Try again</button>
          </div>
        )}
        {!meetingsQuery.isLoading && meetings.length > 0 && (
          <div className="meeting-picker mt-4 flex flex-wrap gap-2" aria-label="Open meeting details">
            {meetings.map((meeting) => (
              <button
                key={meeting.id}
                type="button"
                className={meeting.id === selectedId ? "button-secondary selected" : "button-secondary"}
                onClick={() => setSelectedId(meeting.id)}
              >
                {meeting.title}
              </button>
            ))}
          </div>
        )}
      </section>

      {selected && (
        <section className="panel meeting-detail mt-4" aria-label="Meeting details">
          <div className="section-heading">
            <div>
              <h2>{selected.title}</h2>
              <p>{formatDateTime(selected.startsAt)}{selected.endsAt ? ` – ${formatDateTime(selected.endsAt)}` : ""}</p>
            </div>
            <button className="button-quiet" aria-label="Close details" onClick={() => setSelectedId(null)}>
              <X size={16} />
            </button>
          </div>
          {selected.description && <p className="muted">{selected.description}</p>}

          <div className="meeting-detail-grid mt-4 grid gap-6 md:grid-cols-2">
            <div>
              <h3><ClipboardList size={15} /> Attendance</h3>
              {selected.participants.length ? (
                <>
                  <ul className="attendance-list mb-3 grid gap-2">
                    {selected.participants.map((participant) => (
                      <li key={participant}>
                        <label>
                          <input
                            type="checkbox"
                            checked={attendanceDraft[participant] ?? false}
                            onChange={(event) =>
                              setAttendanceDraft((current) => ({
                                ...current,
                                [participant]: event.target.checked,
                              }))
                            }
                          />
                          {participant}
                        </label>
                      </li>
                    ))}
                  </ul>
                  <button className="button-secondary" onClick={() => void saveAttendance()} disabled={busy}>
                    <Check size={15} /> Save attendance
                  </button>
                </>
              ) : (
                <p className="muted">No participants were invited.</p>
              )}
            </div>
            <div>
              <h3><Sparkles size={15} /> AI summary</h3>
              <label className="meeting-transcript mb-3 grid gap-2">
                Transcript
                <Textarea
                  value={transcript}
                  onChange={(event) => setTranscript(event.target.value)}
                  placeholder="Paste the meeting transcript…"
                  rows={5}
                />
              </label>
              <button className="button-primary" onClick={() => void generateSummary()} disabled={busy}>
                <Sparkles size={15} /> Generate summary
              </button>
              {selected.summary && (
                <div className="meeting-summary mt-4 rounded-control border border-border bg-surface-muted p-3">
                  <b>Summary</b>
                  <p>{selected.summary}</p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {open && (
        <div className="modal-backdrop" role="presentation">
          <form className="modal-card" onSubmit={(event) => void create(event)}>
            <h2>Schedule a meeting</h2>
            <p className="muted">Add the key details and invite attendees.</p>
            <label>
              Meeting title
              <input
                required
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="Weekly project sync"
              />
            </label>
            <label>
              Date
              <input
                required
                type="date"
                value={form.date}
                onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
              />
            </label>
            <label>
              Start time
              <input
                required
                type="time"
                value={form.start}
                onChange={(event) => setForm((current) => ({ ...current, start: event.target.value }))}
              />
            </label>
            <label>
              End time
              <input
                required
                type="time"
                value={form.end}
                onChange={(event) => setForm((current) => ({ ...current, end: event.target.value }))}
              />
            </label>
            <label>
              Participants
              <input
                value={form.participants}
                onChange={(event) => setForm((current) => ({ ...current, participants: event.target.value }))}
                placeholder="User IDs, separated by commas"
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => {
                  resetForm();
                  setOpen(false);
                }}
              >
                Cancel
              </button>
              <button className="button-primary" disabled={busy}>Schedule</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
