"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, MessageSquareText, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { workspaceApi } from "@/lib/api/services/workspace";

function answerText(payload: unknown): string {
  if (typeof payload === "string") return payload;
  if (payload !== null && typeof payload === "object" && !Array.isArray(payload)) {
    const row = payload as Record<string, unknown>;
    const candidate = row.answer ?? row.response ?? row.message;
    if (typeof candidate === "string") return candidate;
  }
  return JSON.stringify(payload);
}

export function AskAiPanel() {
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [lastQuery, setLastQuery] = useState("");

  async function ask(query: string) {
    const trimmed = query.trim();
    if (trimmed === "" || asking) return;
    setLastQuery(trimmed);
    setAsking(true);
    setAnswer("");
    setError("");
    try {
      // workspaceApi.ask posts { query } to /ai/ask.
      const payload = await workspaceApi.ask(trimmed);
      setAnswer(answerText(payload));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The assistant is unavailable right now.");
    } finally {
      setAsking(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(prompt);
  }

  return (
    <section className="panel dashboard-assistant-panel">
      <div className="section-heading">
        <div><h2>Ask AI</h2><p>Get help with your workspace</p></div>
        <Link href="/assistant" className="assistant-open-link">Open assistant</Link>
        <span className="assistant-icon"><Sparkles size={17} aria-hidden="true" /></span>
      </div>
      <form className="assistant-form" onSubmit={submit}>
        <input
          aria-label="Ask CollabSpace AI"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ask anything..."
        />
        <button type="submit" aria-label="Send question" disabled={asking || prompt.trim() === ""}>
          <Send size={16} aria-hidden="true" />
        </button>
      </form>
      {asking && (
        <div className="assistant-answer assistant-pending" role="status">
          <div className="w-full space-y-2">
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      )}
      {!asking && error !== "" && (
        <div className="assistant-answer" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <div className="w-full">
            <p>{error}</p>
            <Button variant="ghost" size="sm" onClick={() => void ask(lastQuery)}>Retry</Button>
          </div>
        </div>
      )}
      {!asking && error === "" && answer !== "" && (
        <div className="assistant-answer">
          <MessageSquareText size={15} aria-hidden="true" />
          <p>{answer}</p>
        </div>
      )}
      {!asking && error === "" && answer === "" && (
        <div className="dashboard-ai-hint">
          <Sparkles size={15} aria-hidden="true" />
          <span>Ask about projects, deadlines, or team progress.</span>
        </div>
      )}
    </section>
  );
}
