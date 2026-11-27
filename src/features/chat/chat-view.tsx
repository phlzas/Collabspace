"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Inbox, MessageCircle, MessageSquare, MoreVertical, Pencil, Phone, Search, Send, Video, X } from "lucide-react";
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
  const [chatSearch, setChatSearch] = useState("");
  const [messageSearch, setMessageSearch] = useState("");
  const [showMessageSearch, setShowMessageSearch] = useState(false);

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

  const visibleProjects = useMemo(() => projects.filter((project) => project.name.toLowerCase().includes(chatSearch.toLowerCase())), [projects, chatSearch]);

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
    () => messages.filter((message) => message.parentId === null && message.body.toLowerCase().includes(messageSearch.toLowerCase())),
    [messages, messageSearch],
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
          <div className="chat-sidebar-title"><h1>Chats</h1><Search size={17} /></div>
          <label className="chat-filter"><span className="sr-only">Search chats</span><input value={chatSearch} onChange={(event) => setChatSearch(event.target.value)} placeholder="Search chats" /></label>
          <button className={`chat-inbox-row ${projectId === "" ? "active" : ""}`} onClick={() => { setProjectId(""); setThreadRootId(null); }}><Inbox size={15} /> Inbox</button>
          <h2 className="chat-list-heading">Project Chats</h2>
          {projectsQuery.isError && (
            <p className="form-error">Projects could not be loaded.</p>
          )}
          <div className="chat-project-list">
            {visibleProjects.map((project) => <button key={project.id} className={`chat-project-row ${project.id === projectId ? "active" : ""}`} onClick={() => { setProjectId(project.id); setThreadRootId(null); }}><span className="chat-project-icon"><MessageCircle size={15} /></span><span><b>{project.name}</b><small>Public Channel</small><em>{project.id === projectId ? rootMessages.at(-1)?.body ?? "No messages yet" : "Open project conversation"}</em></span><time>{project.id === projectId && rootMessages.length ? formatTime(rootMessages.at(-1)?.createdAt ?? "") : ""}</time></button>)}
            {!visibleProjects.length && <p className="muted">No project chats match your search.</p>}
          </div>
          <h2 className="chat-list-heading chat-dm-heading">Direct Messages</h2>
          <p className="chat-direct-unavailable">Direct messages need a private conversation endpoint. The available API collection only documents project messages.</p>
        </aside>

        <section className="chat-main">
          <div className="chat-top">
            <div>
              <h2>{selectedProject ? "Public Channel" : "Select Chat"}</h2>
              <p>{selectedProject?.name ?? "Choose a project or person to open a conversation."}</p>
            </div>
            {selectedProject ? <div className="chat-actions">{showMessageSearch ? <input className="chat-inline-search" aria-label="Search messages" placeholder="Search messages" value={messageSearch} onChange={(event) => setMessageSearch(event.target.value)} /> : null}<button aria-label="Search messages" onClick={() => { setShowMessageSearch((current) => !current); setMessageSearch(""); }}><Search size={16} /></button><button aria-label="Start audio call" title="Audio call"><Phone size={16} /></button><button aria-label="Start video call" title="Video call"><Video size={16} /></button><button aria-label="More chat actions"><MoreVertical size={16} /></button></div> : null}
          </div>

          <div className="message-list">
            {!projectId ? (
              <div className="empty-panel">
                <MessageCircle size={28} />
                <h3>Select Chat</h3>
                <p>Select a project channel to read and join its conversation.</p>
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
              placeholder="Write a message"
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
