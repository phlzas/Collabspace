"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MessageCircle, MessageSquare, Pencil, Send, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/common/page-heading";
import { chatService } from "@/lib/api/services/chat";
import { projectsService } from "@/lib/api/services/projects";
import { records } from "@/lib/api/services/workspace";
import { useAuth } from "@/lib/hooks/use-auth";
import {
  normalizeMessage,
  normalizeProject,
  type ChatMessage,
  type ChatProjectOption,
} from "./types";

const POLL_INTERVAL_MS = 15_000;

function initials(name: string): string {
  return name
    .split(/\s+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function formatTime(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(date);
}

export function ChatView() {
  const qc = useQueryClient();
  const { user, refresh } = useAuth();
  const [projectId, setProjectId] = useState("");
  const [body, setBody] = useState("");
  const [threadRootId, setThreadRootId] = useState<string | null>(null);
  const [threadBody, setThreadBody] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const projectsQuery = useQuery({
    queryKey: ["chat-projects"],
    queryFn: () => projectsService.list("per_page=100"),
  });

  const projects = useMemo<ChatProjectOption[]>(() => {
    return records(projectsQuery.data)
      .map(normalizeProject)
      .filter((project) => project.id.length > 0);
  }, [projectsQuery.data]);

  useEffect(() => {
    if (projectId || projects.length === 0) return;
    const first = projects[0];
    if (first) setProjectId(first.id);
  }, [projects, projectId]);

  const messagesQuery = useQuery({
    queryKey: ["chat-messages", projectId],
    queryFn: () => chatService.listMessages(projectId),
    enabled: projectId.length > 0,
    refetchInterval: POLL_INTERVAL_MS,
  });

  const messages = useMemo<ChatMessage[]>(() => {
    return records(messagesQuery.data).map(normalizeMessage).filter((message) => message.id.length > 0);
  }, [messagesQuery.data]);

  const rootMessages = useMemo(
    () => messages.filter((message) => message.parentId === null),
    [messages],
  );

  const threadReplies = useMemo(
    () => (threadRootId ? messages.filter((message) => message.parentId === threadRootId) : []),
    [messages, threadRootId],
  );

  const threadRoot = useMemo(
    () => (threadRootId ? messages.find((message) => message.id === threadRootId) ?? null : null),
    [messages, threadRootId],
  );

  useEffect(() => {
    if (!projectId) return;
    void chatService.markRead(projectId).catch(() => undefined);
  }, [projectId]);

  const refreshMessages = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: ["chat-messages", projectId] });
  }, [qc, projectId]);

  const send = useCallback(
    async (event: FormEvent, parentId: string | null, text: string, clear: () => void) => {
      event.preventDefault();
      const trimmed = text.trim();
      if (!trimmed || !projectId || sending) return;
      setSending(true);
      try {
        await chatService.sendMessage(projectId, {
          message: trimmed,
          parent_id: parentId,
          mentions: [],
        });
        clear();
        await refreshMessages();
        toast.success(parentId ? "Reply sent" : "Message sent");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Message could not be sent");
      } finally {
        setSending(false);
      }
    },
    [projectId, refreshMessages, sending],
  );

  const saveEdit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      if (!editingId || !editingBody.trim()) return;
      try {
        await chatService.editMessage(editingId, { message: editingBody.trim() });
        setEditingId(null);
        setEditingBody("");
        await refreshMessages();
        toast.success("Message updated");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Message could not be updated");
      }
    },
    [editingBody, editingId, refreshMessages],
  );

  const selectedProject = projects.find((project) => project.id === projectId);

  return (
    <>
      <PageHeading
        eyebrow="TEAM CONVERSATIONS"
        title="Chats"
        description="Keep project conversations close to the work."
      />
      <div
        className="chat-shell"
        style={threadRoot ? { gridTemplateColumns: "240px minmax(0,1fr) 320px" } : undefined}
      >
        <aside className="chat-sidebar">
          <label>
            Project
            <select
              aria-label="Select project"
              className="h-10 w-full rounded-control border border-input bg-surface px-3 text-sm text-foreground"
              value={projectId}
              onChange={(event) => {
                setProjectId(event.target.value);
                setThreadRootId(null);
              }}
            >
              <option value="">Select a project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          {projectsQuery.isError && (
            <p className="form-error">Projects could not be loaded.</p>
          )}
          <div className="chat-channel active">
            <MessageCircle size={17} />
            <span>
              <b>{selectedProject?.name ?? "Project chat"}</b>
              <small>Messages update automatically</small>
            </span>
          </div>
        </aside>

        <section className="chat-main">
          <div className="chat-top">
            <div>
              <h2>{selectedProject ? `${selectedProject.name} conversation` : "Project conversation"}</h2>
              <p>Messages refresh every 15 seconds</p>
            </div>
            <span className="live-dot">Polling</span>
          </div>

          <div className="message-list">
            {!projectId ? (
              <div className="empty-panel">
                <MessageCircle size={28} />
                <h3>Choose a project</h3>
                <p>Select a project to read and join its conversation.</p>
              </div>
            ) : messagesQuery.isLoading ? (
              <p className="muted">Loading conversation…</p>
            ) : rootMessages.length ? (
              rootMessages.map((message) => (
                <MessageRow
                  key={message.id}
                  message={message}
                  replyCount={threadReplies.filter((reply) => reply.parentId === message.id).length}
                  canEdit={!!user && !!message.authorId && user.id === message.authorId}
                  editing={editingId === message.id}
                  editingBody={editingBody}
                  onEditingBodyChange={setEditingBody}
                  onStartEdit={() => {
                    setEditingId(message.id);
                    setEditingBody(message.body);
                  }}
                  onCancelEdit={() => {
                    setEditingId(null);
                    setEditingBody("");
                  }}
                  onSaveEdit={(event) => void saveEdit(event)}
                  onOpenThread={() => setThreadRootId(message.id)}
                />
              ))
            ) : (
              <div className="empty-panel">
                <MessageCircle size={28} />
                <h3>Start the conversation</h3>
                <p>Share an update or ask your team a question.</p>
              </div>
            )}
            {messagesQuery.isError && (
              <div className="notice">Chat service is unavailable. You can try again shortly.</div>
            )}
          </div>

          <form
            className="message-compose"
            onSubmit={(event) =>
              void send(event, null, body, () => setBody(""))
            }
          >
            <input
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Write a message…"
              aria-label="Message"
              disabled={!projectId || sending}
            />
            <button className="button-primary" aria-label="Send message" disabled={!projectId || sending}>
              <Send size={16} />
            </button>
          </form>
        </section>

        {threadRoot && (
          <aside className="chat-thread min-w-0 border-l border-border bg-surface" aria-label="Thread">
            <div className="chat-top">
              <div>
                <h2>Thread</h2>
                <p>{threadReplies.length} {threadReplies.length === 1 ? "reply" : "replies"}</p>
              </div>
              <button
                type="button"
                className="button-quiet"
                aria-label="Close thread"
                onClick={() => {
                  setThreadRootId(null);
                  setThreadBody("");
                }}
              >
                <X size={16} />
              </button>
            </div>
            <div className="message-list">
              <MessageRow
                message={threadRoot}
                replyCount={threadReplies.length}
                canEdit={false}
                editing={false}
                editingBody=""
                onEditingBodyChange={() => undefined}
                onStartEdit={() => undefined}
                onCancelEdit={() => undefined}
                onSaveEdit={() => undefined}
                onOpenThread={() => undefined}
              />
              {threadReplies.map((reply) => (
                <MessageRow
                  key={reply.id}
                  message={reply}
                  replyCount={0}
                  canEdit={!!user && !!reply.authorId && user.id === reply.authorId}
                  editing={editingId === reply.id}
                  editingBody={editingBody}
                  onEditingBodyChange={setEditingBody}
                  onStartEdit={() => {
                    setEditingId(reply.id);
                    setEditingBody(reply.body);
                  }}
                  onCancelEdit={() => {
                    setEditingId(null);
                    setEditingBody("");
                  }}
                  onSaveEdit={(event) => void saveEdit(event)}
                  onOpenThread={() => undefined}
                />
              ))}
            </div>
            <form
              className="message-compose"
              onSubmit={(event) =>
                void send(event, threadRoot.id, threadBody, () => setThreadBody(""))
              }
            >
              <input
                value={threadBody}
                onChange={(event) => setThreadBody(event.target.value)}
                placeholder="Reply in thread…"
                aria-label="Thread reply"
                disabled={sending}
              />
              <button className="button-primary" aria-label="Send reply" disabled={sending}>
                <Send size={16} />
              </button>
            </form>
          </aside>
        )}
      </div>
    </>
  );
}

interface MessageRowProps {
  readonly message: ChatMessage;
  readonly replyCount: number;
  readonly canEdit: boolean;
  readonly editing: boolean;
  readonly editingBody: string;
  readonly onEditingBodyChange: (value: string) => void;
  readonly onStartEdit: () => void;
  readonly onCancelEdit: () => void;
  readonly onSaveEdit: (event: FormEvent) => void;
  readonly onOpenThread: () => void;
}

function MessageRow({
  message,
  replyCount,
  canEdit,
  editing,
  editingBody,
  onEditingBodyChange,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onOpenThread,
}: MessageRowProps) {
  return (
    <article className="message">
      <span className="message-avatar">{initials(message.author)}</span>
      <div className="message-body min-w-0 flex-1">
        <b>
          {message.author} <small>{formatTime(message.createdAt)}</small>
          {message.editedAt ? <small>edited</small> : null}
        </b>
        {editing ? (
          <form className="message-edit mt-2 flex gap-2" onSubmit={onSaveEdit}>
            <input
              value={editingBody}
              onChange={(event) => onEditingBodyChange(event.target.value)}
              aria-label="Edit message"
              autoFocus
            />
            <button type="submit" aria-label="Save message"><Check size={15} /></button>
            <button type="button" aria-label="Cancel edit" onClick={onCancelEdit}><X size={15} /></button>
          </form>
        ) : (
          <p>{message.body}</p>
        )}
        <div className="message-actions mt-2 flex gap-3">
          {message.parentId === null && (
            <button type="button" onClick={onOpenThread}>
              <MessageSquare size={13} /> {replyCount ? `${replyCount} replies` : "Reply in thread"}
            </button>
          )}
          {canEdit && !editing && (
            <button type="button" onClick={onStartEdit}>
              <Pencil size={13} /> Edit
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
