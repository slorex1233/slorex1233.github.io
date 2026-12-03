"use client";

import { useState } from "react";
import type { useWorkspace as UseWorkspace } from "@/lib/useWorkspace";

type WS = ReturnType<typeof UseWorkspace>;

export function NotesView({ ws }: { ws: WS }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const open = ws.notes.find((n) => n.id === openId);

  const filtered = ws.notes.filter((n) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
  });

  if (open) {
    return (
      <div className="view-pane nd-fade-in">
        <header className="mb-3 flex items-center justify-between">
          <button onClick={() => setOpenId(null)} className="text-sm text-[var(--nd-primary)]">‹ Notes</button>
          <button
            onClick={() => { if (window.confirm(`Delete note “${open.title || "Untitled note"}”?`)) { ws.removeNote(open.id); setOpenId(null); } }}
            className="text-sm text-red-400"
          >
            Delete
          </button>
        </header>
        <input
          value={open.title}
          onChange={(e) => ws.editNote(open.id, { title: e.target.value })}
          placeholder="Title"
          className="nd-input mb-3 text-xl font-bold"
        />
        <textarea
          value={open.body}
          onChange={(e) => ws.editNote(open.id, { body: e.target.value })}
          placeholder="Start writing…"
          className="nd-input min-h-[300px]"
        />
      </div>
    );
  }

  return (
    <div className="view-pane nd-fade-in">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Notes</h1>
        <button
          onClick={() => {
            const n = ws.addNote();
            setOpenId(n.id);
          }}
          className="btn btn-primary text-sm"
        >
          + New
        </button>
      </header>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search notes"
        className="nd-input mb-4"
      />
      <div className="space-y-2">
        {filtered.length === 0 && (
          <p className="mt-8 text-center text-sm text-[var(--nd-text-muted)]">
            {ws.notes.length === 0 ? "No notes yet. Tap New to start one." : "No matches."}
          </p>
        )}
        {filtered.map((n) => (
          <button
            key={n.id}
            onClick={() => setOpenId(n.id)}
            className="glass-card-enhanced flex w-full flex-col gap-1 p-3 text-left transition-transform hover:scale-[1.01]"
          >
            <span className="truncate font-medium">{n.title || "Untitled note"}</span>
            <span className="truncate text-xs text-[var(--nd-text-muted)]">
              {n.body.trim().split("\n")[0] || "No content"}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
