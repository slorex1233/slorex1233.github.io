"use client";

import { useState, useRef, useEffect } from "react";
import { VoiceInput } from "./VoiceInput";
import { NeuroIcon } from "./NeuroIcon";
import type { useWorkspace as UseWorkspace } from "@/lib/useWorkspace";

type WS = ReturnType<typeof UseWorkspace>;

export function ChatView({ ws, onNavigate }: { ws: WS; onNavigate: (t: any) => void }) {
  const [draft, setDraft] = useState("");
  const [showConvs, setShowConvs] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const conv = ws.activeConversation;
  const availableConvs = ws.conversations.filter((c) => !c.archived);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [conv?.messages.length, ws.thinking, ws.streamingText]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const message = draft.trim();
    if (!message || ws.thinking) return;
    if (!conv) {
      const newConv = ws.newConversation();
      ws.send(newConv.id, message);
    } else {
      ws.send(conv.id, message);
    }
    setDraft("");
  }

  return (
    <section className="view-pane chat-view nd-fade-in">
      <header className="chat-header">
        <button onClick={() => setShowConvs((v) => !v)} className="chat-title-button" aria-expanded={showConvs}>
          <span className="chat-title-icon"><NeuroIcon name="spark" tone="violet" size="sm" /></span>
          <span className="chat-title-copy"><small>WORKSPACE / CHAT</small><strong>{conv?.title ?? "New conversation"}</strong></span>
          <span className={`chat-chevron ${showConvs ? "is-open" : ""}`}>⌄</span>
        </button>
        <div className="chat-header-actions">
          {conv && (
            <label className="chat-project-context">
              <span className="sr-only">Project context</span>
              <select
                value={conv.projectId || ""}
                onChange={(event) => ws.moveConversationToProject(conv.id, event.target.value || undefined)}
                aria-label="Choose project context"
                title="Attach this conversation to a project"
              >
                <option value="">Personal</option>
                {ws.projects.filter((project) => !project.archived).map((project) => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </label>
          )}
          <button onClick={() => { ws.newConversation(); setShowConvs(false); }} className="icon-button" aria-label="New conversation"><NeuroIcon name="plus" size="sm" /></button>
          {conv && conv.messages.length > 0 && <button onClick={() => { if (window.confirm("Clear all messages in this conversation?")) ws.clearConversation(conv.id); }} className="chat-clear">Clear</button>}
        </div>
      </header>

      {showConvs && (
        <div className="conversation-popover nd-scale-in">
          <div className="popover-heading"><span>YOUR CONVERSATIONS</span><small>{availableConvs.length} total</small></div>
          {availableConvs.map((c) => (
            <div key={c.id} className={`conversation-option ${c.id === ws.activeConversationId ? "selected" : ""}`}>
              <button onClick={() => { ws.setActiveConversation(c.id); setShowConvs(false); }} className="conversation-select">
                <span className="conversation-dot" /><span><strong>{c.title || "Untitled conversation"}</strong><small>{c.messages.length} messages</small></span>
              </button>
              <button onClick={() => { if (window.confirm(`Delete “${c.title || "Untitled conversation"}”? This cannot be undone.`)) { ws.deleteConversation(c.id); if (c.id === ws.activeConversationId) setShowConvs(false); } }} className="conversation-delete" aria-label={`Delete ${c.title}`}>×</button>
            </div>
          ))}
          {availableConvs.length === 0 && <p className="popover-empty">Your conversation history will appear here.</p>}
        </div>
      )}

      <div className="chat-feed" aria-live="polite">
        {(!conv || conv.messages.length === 0) && (
          <div className="chat-empty">
            <div className="chat-empty-orb"><div /><i /><b /></div>
            <span className="eyebrow">A FRESH SPACE</span>
            <h1>What’s on your mind?</h1>
            <p>Ask a question, explore an idea or turn a rough thought into a plan.</p>
            <div className="suggestion-row">
              <button onClick={() => setDraft("Help me think through an idea…")}>✦ Think through an idea</button>
              <button onClick={() => setDraft("Help me make a clear action plan…")}>↗ Make an action plan</button>
            </div>
          </div>
        )}

        {conv?.messages.map((m) => (
          <div key={m.id} className={`message-row ${m.role === "user" ? "message-user" : "message-assistant"}`}>
            {m.role === "assistant" && <div className="message-avatar"><NeuroIcon name="spark" size="sm" tone="violet" /></div>}
            <div className={`message-card ${m.role === "user" ? "msg-bubble-user" : "msg-bubble-assistant"}`}>
              <div className="message-role">{m.role === "user" ? "YOU" : "NEURODESK"}</div>
              <div className="message-content">{m.content}</div>
              {m.role === "assistant" && (
                <button onClick={() => { ws.addNote("", m.content); onNavigate("notes"); }} className="save-message"><NeuroIcon name="note" size="sm" tone="amber" /> Save as note</button>
              )}
            </div>
          </div>
        ))}

        {ws.thinking && (
          <div className="message-row message-assistant">
            <div className="message-avatar"><NeuroIcon name="spark" size="sm" tone="violet" /></div>
            <div className="message-card msg-bubble-assistant thinking-card">
              <div className="message-role">NEURODESK · THINKING</div>
              <div className="thinking-line"><span /><span /><span />{ws.streamingText || "Connecting the dots…"}</div>
              <button type="button" onClick={ws.stop} className="stop-generation">Stop generating</button>
            </div>
          </div>
        )}
        {ws.error && <p role="alert" className="chat-error">{ws.error}</p>}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="chat-composer">
        <div className="composer-tools"><span className="composer-model"><i /> {conv?.model || providerLabel(ws.providers, ws.settings.defaultProviderId)}</span><span className="composer-hint">AI can make mistakes</span></div>
        <div className="composer-input-row">
          <VoiceInput onTranscript={(text) => setDraft((d) => (d ? `${d} ${text}` : text))} disabled={ws.thinking} />
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message NeuroDesk…" aria-label="Message" rows={1} className="composer-input" onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (draft.trim() && !ws.thinking) submit(e as unknown as React.FormEvent); } }} />
          <button type="submit" disabled={!draft.trim() || ws.thinking} className="composer-send" aria-label="Send message"><NeuroIcon name="arrow" tone="violet" size="sm" /></button>
        </div>
      </form>
    </section>
  );
}

function providerLabel(providers: WS["providers"], defaultId: string | null) {
  return providers.find((provider) => provider.id === defaultId)?.model || "AI model";
}
