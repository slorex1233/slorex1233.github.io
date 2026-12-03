"use client";

import { useState } from "react";
import { NeuroIcon } from "./NeuroIcon";

export type Tab =
  | "hub" | "chat" | "tools" | "memory" | "projects"
  | "prompts" | "notes" | "settings" | "providers" | "backup";

const PRIMARY: { id: Tab; label: string; icon: "spark" | "chat" | "folder" | "toolbox" }[] = [
  { id: "hub", label: "Home", icon: "spark" },
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "projects", label: "Projects", icon: "folder" },
  { id: "tools", label: "Tools", icon: "toolbox" },
];

const MORE: { id: Tab; label: string; caption: string; icon: "brain" | "prompt" | "note" | "plug" | "database" | "settings"; tone: "violet" | "cyan" | "mint" | "amber" | "blue" | "rose" }[] = [
  { id: "memory", label: "Memory", caption: "Your AI context", icon: "brain", tone: "violet" },
  { id: "prompts", label: "Prompt Studio", caption: "Reusable instructions", icon: "prompt", tone: "cyan" },
  { id: "notes", label: "Notes", caption: "Ideas and drafts", icon: "note", tone: "amber" },
  { id: "providers", label: "AI Providers", caption: "Models and endpoints", icon: "plug", tone: "mint" },
  { id: "backup", label: "Backup & Restore", caption: "Your workspace data", icon: "database", tone: "blue" },
  { id: "settings", label: "Settings", caption: "Tune your experience", icon: "settings", tone: "rose" },
];

export function BottomNav({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE.some((item) => item.id === active);
  const navigate = (tab: Tab) => {
    onChange(tab);
    setMoreOpen(false);
  };

  return (
    <>
      {moreOpen && <button className="nav-scrim" aria-label="Close menu" onClick={() => setMoreOpen(false)} />}
      {moreOpen && (
        <section className="more-panel nd-scale-in" aria-label="All workspace sections">
          <div className="more-panel-heading">
            <div><span className="eyebrow">YOUR WORKSPACE</span><h2>Explore NeuroDesk</h2></div>
            <button className="more-close" onClick={() => setMoreOpen(false)} aria-label="Close menu">×</button>
          </div>
          <div className="more-grid">
            {MORE.map((item) => (
              <button key={item.id} className={`more-link ${active === item.id ? "is-active" : ""}`} onClick={() => navigate(item.id)}>
                <NeuroIcon name={item.icon} tone={item.tone} size="md" />
                <span><strong>{item.label}</strong><small>{item.caption}</small></span>
                <span className="more-chevron">›</span>
              </button>
            ))}
          </div>
          <p className="more-footer">A quiet space for complex thinking.</p>
        </section>
      )}
      <nav className="bottom-nav safe-bottom" aria-label="Main navigation">
        {PRIMARY.map((item) => {
          const selected = active === item.id;
          return (
            <button key={item.id} type="button" onClick={() => navigate(item.id)} aria-current={selected ? "page" : undefined} className={`nav-item ${selected ? "is-active" : ""}`}>
              <span className="nav-icon-wrap"><NeuroIcon name={item.icon} size="sm" tone={selected ? "violet" : "blue"} /></span>
              <span>{item.label}</span>
            </button>
          );
        })}
        <button type="button" onClick={() => setMoreOpen((open) => !open)} aria-expanded={moreOpen} aria-haspopup="true" className={`nav-item ${moreActive || moreOpen ? "is-active" : ""}`}>
          <span className="nav-icon-wrap"><span className="more-dots"><i /><i /><i /></span></span>
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
