"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Textarea } from "@/components/ui/textarea";
import { meetingsService } from "@/lib/api/services/meetings";
import { projectsService } from "@/lib/api/services/projects";
import { records } from "@/lib/api/services/workspace";
import { normalizeMeeting, toStartsAt, type MeetingRow } from "./types";
import { pretty } from "@/lib/api/services/workspace";

interface MeetingForm {
  projectId: string;
  title: string;
  date: string;
  start: string;
  end: string;
  participants: string;
  meetingLink: string;
}

const EMPTY_FORM: MeetingForm = {
  projectId: "",
  title: "",
  date: "",
  start: "09:00",
  end: "10:00",
  participants: "",
  meetingLink: "",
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
  const [transcriptLanguage, setTranscriptLanguage] = useState("English");
  const [busy, setBusy] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [detailTab, setDetailTab] = useState<"summary" | "notes" | "comments">("summary");

  const projectsQuery = useQuery({ queryKey: ["meeting-projects"], queryFn: () => projectsService.list("per_page=100") });
  const projectOptions = useMemo(() => records(projectsQuery.data), [projectsQuery.data]);

  useEffect(() => {
    if (form.projectId || !projectOptions.length) return;
    const firstProject = projectOptions[0];
    if (firstProject) setForm((current) => ({ ...current, projectId: String(firstProject.id ?? "") }));
  }, [form.projectId, projectOptions]);

  const meetingsQuery = useQuery({
    queryKey: ["meetings"],
    queryFn: () => meetingsService.list("time_filter=upcoming&per_page=100"),
  });

  const meetings = useMemo<MeetingRow[]>(() => {
    return records(meetingsQuery.data)
      .map(normalizeMeeting)
      .filter((meeting) => meeting.id.length > 0);
  }, [meetingsQuery.data]);

  const selectedDetailQuery = useQuery({
    queryKey: ["meeting-detail", selectedId],
    queryFn: () => meetingsService.get(selectedId ?? ""),
    enabled: selectedId !== null,
  });
  const selected = useMemo(() => {
    if (!selectedId) return null;
    const base = meetings.find((meeting) => meeting.id === selectedId);
    if (!base) return null;
    const raw = selectedDetailQuery.data;
    if (raw === null || typeof raw !== "object") return base;
    const root = raw as Record<string, unknown>;
    const detail = root.meeting !== null && typeof root.meeting === "object" ? root.meeting as Record<string, unknown> : root;
    return normalizeMeeting({ ...base, ...detail, id: detail.id ?? base.id });
  }, [meetings, selectedDetailQuery.data, selectedId]);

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
      if (!form.projectId) {
        toast.error("Select a project.");
        return;
      }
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
      const meetingLink = form.meetingLink.trim();
      if (!meetingLink) {
        toast.error("Enter a meeting link.");
        return;
      }
      const participants = parseParticipants(form.participants);
      setBusy(true);
      try {
        const [meetingDate, startTime] = form.start ? [form.date, `${form.start}:00`] : ["", ""];
        const endTime = form.end ? `${form.end}:00` : "";
        const payload = {
          project_id: form.projectId,
          title: form.title.trim(),
          description: "",
          meeting_date: meetingDate,
          start_time: startTime,
          end_time: endTime,
          attendee_ids: participants,
          meeting_link: meetingLink,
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

  const weekStart = useMemo(() => {
    const date = new Date();
    const mondayOffset = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - mondayOffset + weekOffset * 7);
    date.setHours(0, 0, 0, 0);
    return date;
  }, [weekOffset]);
  const weekDays = useMemo(() => Array.from({ length: 5 }, (_, index) => { const day = new Date(weekStart); day.setDate(day.getDate() + index); return day; }), [weekStart]);
  const weekLabel = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(weekStart);
  const timeSlots = Array.from({ length: 9 }, (_, index) => index + 8);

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

  return (
    <>
      {selected ? (
        <div className="meeting-detail-page">
          <div className="meeting-breadcrumb"><button onClick={() => setSelectedId(null)}>Meetings</button><span>›</span><strong>{selected.title}</strong></div>
          <header className="meeting-detail-heading"><div><h1>{selected.title}</h1><div className="meeting-detail-meta"><span><CalendarDays size={14} /> {selected.projectName || "Project"}</span><span>{formatDateTime(selected.startsAt)}</span><span>{selected.participants.length} attendees</span></div></div><button className="button-secondary" onClick={() => setSelectedId(null)}>Back to calendar</button></header>
          <div className="meeting-detail-layout">
            <main className="meeting-detail-main">
              <div className="meeting-recording">{selected.meetingLink ? <a href={selected.meetingLink} target="_blank" rel="noreferrer">Open meeting recording or call</a> : <span><CalendarDays size={32} />Meeting recording</span>}</div>
              <section className="meeting-summary-card">
                <nav className="meeting-detail-tabs" aria-label="Meeting notes sections">
                  {(["summary", "notes", "comments"] as const).map((tab) => (
                    <button key={tab} className={detailTab === tab ? "active" : ""} onClick={() => setDetailTab(tab)}>
                      {tab === "summary" ? "AI Summary" : tab[0]?.toUpperCase() + tab.slice(1)}
                    </button>
                  ))}
                </nav>
                {detailTab === "summary" ? (
                  <>
                    <h2>AI Generate Summary</h2>
                    {selected.summary ? <p>{selected.summary}</p> : (
                      <>
                        <p>Generate a summary from the meeting transcript.</p>
                        <Textarea value={transcript} onChange={(event) => setTranscript(event.target.value)} placeholder="Paste or edit the meeting transcript…" rows={4} />
                        <button className="button-primary mt-3" onClick={() => void generateSummary()} disabled={busy}><Sparkles size={15} /> Generate summary</button>
                      </>
                    )}
                  </>
                ) : null}
                {detailTab === "notes" ? (
                  <>
                    <h2>Meeting notes</h2>
                    <Textarea value={transcript} onChange={(event) => setTranscript(event.target.value)} placeholder="Add meeting notes or transcript…" rows={8} />
                    <button className="button-primary mt-3" onClick={() => void generateSummary()} disabled={busy}><Sparkles size={15} /> Save and summarize</button>
                  </>
                ) : null}
                {detailTab === "comments" ? <><h2>Comments</h2><p>{selected.description || "No comments have been added to this meeting yet."}</p></> : null}
              </section>
            </main>
            <aside className="meeting-transcript-panel"><header><h2>Meeting Transcripts</h2><SearchableSelect options={[{ value: "English", label: "English" }]} value={transcriptLanguage} onValueChange={setTranscriptLanguage} aria-label="Transcript language" /></header><label className="meeting-transcript-search">⌕ <input placeholder="Search Transcript" /></label>{transcript.trim() ? transcript.split(/\n+/u).filter(Boolean).map((line, index) => <article key={`${index}-${line.slice(0, 12)}`}><time>{`0${index}:00`}</time><span className="team-member-avatar">{(selected.organizer || "M").slice(0, 1)}</span><p>{line}</p></article>) : <p className="muted">Transcript segments will appear here when they are available.</p>}<h3>Attendees</h3>{selected.participants.length ? selected.participants.map((participant) => <label className="meeting-attendee" key={participant}><input type="checkbox" checked={attendanceDraft[participant] ?? false} onChange={(event) => setAttendanceDraft((current) => ({ ...current, [participant]: event.target.checked }))} /><span className="team-member-avatar">{participant.slice(0, 1).toUpperCase()}</span>{participant}</label>) : <p className="muted">No attendee details.</p>}<button className="button-secondary mt-3" onClick={() => void saveAttendance()} disabled={busy}><Check size={14} /> Save attendance</button></aside>
          </div>
        </div>
      ) : <>
        <div className="meeting-calendar-heading"><h1>Meetings</h1><button className="button-primary" onClick={() => setOpen(true)}><Plus size={16} /> Add Meeting</button></div>
        <section className="meeting-calendar panel">
          <header className="meeting-calendar-toolbar"><div className="meeting-calendar-month"><button className="icon-button" aria-label="Previous week" onClick={() => setWeekOffset((value) => value - 1)}><ChevronLeft size={16} /></button><h2>{weekLabel}</h2><button className="icon-button" aria-label="Next week" onClick={() => setWeekOffset((value) => value + 1)}><ChevronRight size={16} /></button></div><button className="button-secondary" onClick={() => setWeekOffset(0)}>This Week</button></header>
          {meetingsQuery.isError ? <div className="error-panel"><p>Unable to load meetings.</p><button className="button-secondary" onClick={() => void refresh()}>Try again</button></div> : <div className="meeting-calendar-scroll"><div className="meeting-week-grid"><div className="meeting-week-head"><span>Time</span>{weekDays.map((day) => <span key={day.toISOString()}>{new Intl.DateTimeFormat("en", { weekday: "short" }).format(day)}<b>{day.getDate()}</b></span>)}</div>{timeSlots.map((hour) => <div className="meeting-week-row" key={hour}><time>{hour === 12 ? "12:00 PM" : `${hour % 12 || 12}:00 ${hour < 12 ? "AM" : "PM"}`}</time>{weekDays.map((day) => { const matches = meetings.filter((meeting) => { const date = new Date(meeting.startsAt); return !Number.isNaN(date.getTime()) && date.toDateString() === day.toDateString() && date.getHours() === hour; }); return <div className="meeting-week-cell" key={`${day.toISOString()}-${hour}`}>{matches.map((meeting) => <button className="meeting-event-card" key={meeting.id} onClick={() => setSelectedId(meeting.id)}><b>{meeting.title}</b><small>{new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(meeting.startsAt))}{meeting.endsAt ? ` – ${new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(meeting.endsAt))}` : ""}</small><span>{meeting.participants.slice(0, 3).map((person) => person.slice(0, 1).toUpperCase()).join(" ")}{meeting.participants.length > 3 ? ` +${meeting.participants.length - 3}` : ""}</span></button>)}</div>;})}</div>)}</div></div>}
          {meetingsQuery.isLoading ? <div className="table-loading"><span /><span /><span /></div> : !meetings.length ? <div className="empty-panel"><h3>No upcoming meetings</h3><p>Schedule a meeting to see it on your calendar.</p></div> : null}
        </section>
      </>}

      {open && (
        <div className="modal-backdrop" role="presentation">
          <form className="modal-card" onSubmit={(event) => void create(event)}>
            <h2>Schedule a meeting</h2>
            <p className="muted">Add the key details and invite attendees.</p>
            <label>
              Project
              <SearchableSelect
                options={[{ value: "", label: "Select a project" }, ...projectOptions.map((project) => ({ value: String(project.id), label: pretty(project.name) }))]}
                value={form.projectId}
                onValueChange={(value) => setForm((current) => ({ ...current, projectId: value }))}
                aria-label="Project"
              />
            </label>
            <label>
              Meeting title
              <Input
                required
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="Weekly project sync"
              />
            </label>
            <label>
              Date
              <Input
                required
                type="date"
                value={form.date}
                onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
              />
            </label>
            <label>
              Start time
              <Input
                required
                type="time"
                value={form.start}
                onChange={(event) => setForm((current) => ({ ...current, start: event.target.value }))}
              />
            </label>
            <label>
              End time
              <Input
                required
                type="time"
                value={form.end}
                onChange={(event) => setForm((current) => ({ ...current, end: event.target.value }))}
              />
            </label>
            <label>
              Participants
              <Input
                value={form.participants}
                onChange={(event) => setForm((current) => ({ ...current, participants: event.target.value }))}
                placeholder="Optional user IDs, separated by commas"
              />
            </label>
            <label>
              Meeting link
              <Input
                required
                type="url"
                value={form.meetingLink}
                onChange={(event) => setForm((current) => ({ ...current, meetingLink: event.target.value }))}
                placeholder="https://..."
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
