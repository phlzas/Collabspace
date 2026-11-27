"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowUp, Mic, Plus, Sparkles, UserRound } from "lucide-react";
import { workspaceApi } from "@/lib/api/services/workspace";
import { Skeleton } from "@/components/ui/skeleton";

type Entry = { role: "user" | "assistant"; text: string };

function answerText(payload: unknown): string {
  if (typeof payload === "string") return payload;
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    const value = payload as Record<string, unknown>;
    const candidate = value.answer ?? value.response ?? value.message;
    if (typeof candidate === "string") return candidate;
  }
  return "I received a response, but it did not contain readable text.";
}

export function AssistantView() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  async function ask(event?: FormEvent<HTMLFormElement>, suggested?: string) {
    event?.preventDefault();
    const text = (suggested ?? prompt).trim();
    if (!text || busy) return;
    setPrompt("");
    setEntries((current) => [...current, { role: "user", text }]);
    setBusy(true);
    setError("");
    try {
      const response = await workspaceApi.ask(text);
      setEntries((current) => [...current, { role: "assistant", text: answerText(response) }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "CollabSpace AI is unavailable right now.");
    } finally {
      setBusy(false);
      requestAnimationFrame(() => {
        const viewport = scrollRef.current;
        if (viewport && typeof viewport.scrollTo === "function") {
          viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
        }
      });
    }
  }

  return <main className="assistant-page">
    <header><h1>Collabspace AI</h1>{entries.length ? <button type="button" className="button-secondary" onClick={() => { setEntries([]); setError(""); }}><Plus size={15} /> New chat</button> : null}</header>
    <section className={`assistant-conversation ${entries.length ? "has-entries" : ""}`} ref={scrollRef} aria-live="polite">
      {entries.length === 0 ? <div className="assistant-welcome"><span><Sparkles size={25} /></span><h2>Hi there 👋</h2><p>Start chatting with Collabspace</p></div> : entries.map((entry, index) => <article className={`assistant-message assistant-message-${entry.role}`} key={`${entry.role}-${index}`}><span className="assistant-message-avatar">{entry.role === "user" ? <UserRound size={15} /> : "CS"}</span><div><small>{entry.role === "user" ? "You" : "CollabSpace AI"}</small><p>{entry.text}</p></div></article>)}
      {busy ? <article className="assistant-message assistant-message-ai"><span className="assistant-message-avatar">CS</span><div className="assistant-answer-skeleton"><Skeleton className="h-3 w-3/4" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-1/2" /></div></article> : null}
      {error ? <p className="assistant-page-error" role="alert">{error}</p> : null}
    </section>
    <div className="assistant-compose-area">
      {entries.length === 0 ? <div className="assistant-suggestions"><button type="button" onClick={() => void ask(undefined, "What should I focus on today?")}>What should I focus on today?</button><button type="button" onClick={() => void ask(undefined, "Summarize my project progress")}>Summarize project progress</button></div> : null}
      <form className="assistant-composer" onSubmit={(event) => void ask(event)}><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void ask(); } }} placeholder="Ask me anything about your workspace..." aria-label="Message to CollabSpace AI" rows={2} /><div><button type="button" aria-label="Add attachment" disabled title="Attachments are not supported by the AI API"><Plus size={16} /></button><span /><button type="button" aria-label="Voice input is not available" disabled title="Voice input is not available"><Mic size={16} /></button><button type="submit" className="assistant-send" disabled={busy || !prompt.trim()} aria-label="Send message"><span>Submit</span><ArrowUp size={15} /></button></div></form>
      <small className="assistant-disclaimer">AI responses may be inaccurate. Verify important details.</small>
    </div>
  </main>;
}
