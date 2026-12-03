"use client";

import { useState } from "react";
import type { useWorkspace as UseWorkspace } from "@/lib/useWorkspace";

type WS = ReturnType<typeof UseWorkspace>;

export function MemoryView({ ws }: { ws: WS }) {
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState("general");

  const filtered = ws.memory.filter((m) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      m.content.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) ||
      m.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <div className="view-pane nd-fade-in">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Memory</h1>
        <span className="text-xs text-[var(--nd-text-muted)]">{ws.memory.length} records</span>
      </header>

      <div className="mb-4 flex gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search memory"
          className="nd-input flex-1"
        />
      </div>

      <div className="glass-card mb-4 p-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a memory record…"
          className="nd-input mb-2 min-h-[60px]"
        />
        <div className="flex gap-2">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="nd-input flex-1">
            <option value="general">General</option>
            <option value="preference">Preference</option>
            <option value="fact">Fact</option>
            <option value="decision">Decision</option>
            <option value="project">Project</option>
          </select>
          <button
            onClick={() => {
              if (draft.trim()) {
                ws.addMemory(draft.trim(), category);
                setDraft("");
              }
            }}
            className="btn btn-primary"
          >
            Add
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 && (
          <p className="mt-8 text-center text-sm text-[var(--nd-text-muted)]">
            {ws.memory.length === 0 ? "No memory yet. Add one above." : "No matches."}
          </p>
        )}
        {filtered.map((m) => (
          <div key={m.id} className="glass-card p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm">{m.content}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <span className="rounded-full bg-[var(--nd-violet-soft)] px-2 py-0.5 text-[10px] text-[var(--nd-violet)]">
                    {m.category}
                  </span>
                  {m.tags.map((t) => (
                    <span key={t} className="rounded-full bg-[var(--nd-surface-2)] px-2 py-0.5 text-[10px] text-[var(--nd-text-muted)]">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  onClick={() => ws.editMemory(m.id, { pinned: !m.pinned })}
                  className={`btn-icon h-8 w-8 text-xs ${m.pinned ? "text-[var(--nd-accent)]" : ""}`}
                  aria-label="Pin"
                >
                  📌
                </button>
                <button
                  onClick={() => ws.editMemory(m.id, { enabled: !m.enabled })}
                  className="btn-icon h-8 w-8 text-xs"
                  aria-label="Toggle"
                >
                  {m.enabled ? "✓" : "○"}
                </button>
                <button
                  onClick={() => { if (window.confirm("Delete this memory record?")) ws.removeMemory(m.id); }}
                  className="btn-icon h-8 w-8 text-xs text-red-400"
                  aria-label="Delete"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
