"use client";

import { useState } from "react";
import type { useWorkspace as UseWorkspace } from "@/lib/useWorkspace";

type WS = ReturnType<typeof UseWorkspace>;

export function ProjectsView({ ws }: { ws: WS }) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const open = ws.projects.find((p) => p.id === openId);
  const visibleProjects = ws.projects.filter((project) => showArchived ? project.archived : !project.archived);

  if (open) {
    return (
      <div className="view-pane nd-fade-in">
        <header className="mb-4 flex items-center justify-between">
          <button onClick={() => setOpenId(null)} className="text-sm text-[var(--nd-primary)]">‹ Back</button>
          <button
            onClick={() => { if (window.confirm(`Delete project “${open.name}”?`)) { ws.removeProject(open.id); setOpenId(null); } }}
            className="text-sm text-red-400"
          >
            Delete
          </button>
        </header>
        <div className="space-y-4">
          <input
            value={open.name}
            onChange={(e) => ws.editProject(open.id, { name: e.target.value })}
            className="nd-input text-xl font-bold"
            placeholder="Project name"
          />
          <textarea
            value={open.description}
            onChange={(e) => ws.editProject(open.id, { description: e.target.value })}
            className="nd-input min-h-[80px]"
            placeholder="Description"
          />
          <textarea
            value={open.instructions}
            onChange={(e) => ws.editProject(open.id, { instructions: e.target.value })}
            className="nd-input min-h-[120px]"
            placeholder="Project instructions (sent as context to AI)"
          />
          <div className="flex gap-2">
            <button
              onClick={() => ws.editProject(open.id, { favorite: !open.favorite })}
              className="btn btn-ghost"
            >
              {open.favorite ? "★ Favorited" : "☆ Favorite"}
            </button>
            <button
              onClick={() => ws.editProject(open.id, { archived: !open.archived })}
              className="btn btn-ghost"
            >
              {open.archived ? "Unarchive" : "Archive"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="view-pane nd-fade-in">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Projects</h1>
          <p className="text-xs text-[var(--nd-text-muted)]">Focused spaces with their own AI instructions</p>
        </div>
        <button type="button" onClick={() => setShowArchived((value) => !value)} className="btn btn-ghost text-xs">
          {showArchived ? "Active projects" : `Archived · ${ws.projects.filter((project) => project.archived).length}`}
        </button>
      </header>

      <div className="glass-card mb-4 p-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Project name"
          className="nd-input mb-2"
        />
        <textarea
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Description (optional)"
          className="nd-input mb-2 min-h-[60px]"
        />
        <button
          onClick={() => {
            if (name.trim()) {
              const p = ws.addProject(name.trim(), desc.trim());
              setName(""); setDesc("");
              setOpenId(p.id);
            }
          }}
          className="btn btn-primary w-full"
        >
          Create project
        </button>
      </div>

      <div className="space-y-2">
        {visibleProjects.length === 0 && (
          <p className="mt-8 text-center text-sm text-[var(--nd-text-muted)]">
            {showArchived ? "No archived projects." : "No projects yet. Create one above."}
          </p>
        )}
        {visibleProjects.map((project) => (
          <div key={project.id} className="glass-card-enhanced flex items-center gap-3 p-3">
            <button type="button" onClick={() => setOpenId(project.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <span className="text-2xl" aria-hidden="true">{project.icon === "folder" ? "📁" : project.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{project.name}</span>
                <span className="block truncate text-xs text-[var(--nd-text-muted)]">
                  {project.description || "No description"}
                </span>
              </span>
              {project.favorite && <span className="text-[var(--nd-accent)]">★</span>}
            </button>
            {project.archived && (
              <button type="button" onClick={() => ws.editProject(project.id, { archived: false })} className="btn btn-ghost text-xs" aria-label={`Restore ${project.name}`}>
                Restore
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
