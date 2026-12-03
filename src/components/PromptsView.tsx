"use client";

import { useState } from "react";
import type { useWorkspace as UseWorkspace } from "@/lib/useWorkspace";

type WS = ReturnType<typeof UseWorkspace>;

export function PromptsView({ ws }: { ws: WS }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [varValues, setVarValues] = useState<Record<string, string>>({});
  const open = ws.prompts.find((p) => p.id === openId);

  if (open) {
    const rendered = open.content.replace(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g, (_, k) => varValues[k] || `{${k}}`);
    return (
      <div className="view-pane nd-fade-in">
        <header className="mb-4 flex items-center justify-between">
          <button onClick={() => setOpenId(null)} className="text-sm text-[var(--nd-primary)]">‹ Back</button>
          <button onClick={() => { if (window.confirm(`Delete prompt “${open.title}”?`)) { ws.removePrompt(open.id); setOpenId(null); } }} className="text-sm text-red-400">Delete</button>
        </header>
        <div className="space-y-4">
          <input
            value={open.title}
            onChange={(e) => ws.editPrompt(open.id, { title: e.target.value })}
            className="nd-input text-xl font-bold"
            placeholder="Prompt title"
          />
          <textarea
            value={open.content}
            onChange={(e) => ws.editPrompt(open.id, { content: e.target.value })}
            className="nd-input min-h-[140px]"
            placeholder="Prompt content — use {variable} for placeholders"
          />
          {open.variables.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[var(--nd-text-soft)]">Variables</h3>
              {open.variables.map((v) => (
                <input
                  key={v}
                  value={varValues[v] || ""}
                  onChange={(e) => setVarValues((s) => ({ ...s, [v]: e.target.value }))}
                  placeholder={v}
                  className="nd-input"
                />
              ))}
            </div>
          )}
          <div className="glass-card p-3">
            <h3 className="mb-2 text-sm font-semibold text-[var(--nd-text-soft)]">Preview</h3>
            <p className="whitespace-pre-wrap text-sm">{rendered}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                const conv = ws.newConversation();
                ws.send(conv.id, rendered);
              }}
              className="btn btn-primary"
            >
              Run in chat
            </button>
            <button
              onClick={() => navigator.clipboard?.writeText(rendered)}
              className="btn btn-ghost"
            >
              Copy
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="view-pane nd-fade-in">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Prompt Studio</h1>
        <span className="text-xs text-[var(--nd-text-muted)]">{ws.prompts.length}</span>
      </header>

      <div className="glass-card mb-4 p-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Prompt title"
          className="nd-input mb-2"
        />
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Prompt content"
          className="nd-input mb-2 min-h-[80px]"
        />
        <button
          onClick={() => {
            if (title.trim()) {
              const p = ws.addPrompt(title.trim(), content.trim());
              setTitle(""); setContent("");
              setOpenId(p.id);
            }
          }}
          className="btn btn-primary w-full"
        >
          Create prompt
        </button>
      </div>

      <div className="space-y-2">
        {ws.prompts.length === 0 && (
          <p className="mt-8 text-center text-sm text-[var(--nd-text-muted)]">
            No prompts yet. Create one above.
          </p>
        )}
        {ws.prompts.map((p) => (
          <button
            key={p.id}
            onClick={() => setOpenId(p.id)}
            className="glass-card flex w-full items-center gap-3 p-3 text-left transition-transform hover:scale-[1.01]"
          >
            <span className="text-2xl">✨</span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{p.title}</div>
              <div className="truncate text-xs text-[var(--nd-text-muted)]">
                {p.content.slice(0, 60) || "No content"}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
