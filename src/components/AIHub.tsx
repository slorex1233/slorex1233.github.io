"use client";

import { useEffect, useMemo, useState } from "react";
import type { useWorkspace as UseWorkspace } from "@/lib/useWorkspace";
import type { Tab } from "./BottomNav";
import { NeuroIcon } from "./NeuroIcon";

type WS = ReturnType<typeof UseWorkspace>;

const ACTIONS: { label: string; detail: string; icon: "chat" | "toolbox" | "brain" | "folder" | "prompt" | "note"; tab: Tab; tone: "violet" | "cyan" | "mint" | "blue" | "amber" | "rose" }[] = [
  { label: "New conversation", detail: "Think it through", icon: "chat", tab: "chat", tone: "violet" },
  { label: "Explore tools", detail: "Make things happen", icon: "toolbox", tab: "tools", tone: "cyan" },
  { label: "Your memory", detail: "Keep useful context", icon: "brain", tab: "memory", tone: "mint" },
  { label: "Projects", detail: "Work with focus", icon: "folder", tab: "projects", tone: "blue" },
  { label: "Prompt studio", detail: "Build better prompts", icon: "prompt", tab: "prompts", tone: "amber" },
  { label: "Quick notes", detail: "Capture a thought", icon: "note", tab: "notes", tone: "rose" },
];

export function AIHub({ ws, onNavigate }: { ws: WS; onNavigate: (t: Tab) => void }) {
  const convs = ws.conversations.filter((c) => !c.archived).slice(0, 4);
  const projects = ws.projects.filter((p) => !p.archived).slice(0, 3);
  const provider = ws.providers.find((p) => p.id === ws.settings.defaultProviderId) || ws.providers[0];
  const totalMessages = useMemo(() => ws.conversations.reduce((sum, c) => sum + c.messages.length, 0), [ws.conversations]);
  // Resolve local time after mount to keep server rendering and hydration identical.
  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  useEffect(() => setCurrentDate(new Date()), []);
  const hour = currentDate?.getHours();
  const greeting = hour === undefined ? "Welcome" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const dateLabel = currentDate
    ? new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(currentDate)
    : "YOUR WORKSPACE";

  return (
    <div className="view-pane home-view nd-fade-in">
      <header className="home-heading">
        <div>
          <span className="eyebrow">{dateLabel.toUpperCase()}</span>
          <h1>{greeting}<span className="heading-period">.</span></h1>
          <p>Your ideas, tools and intelligence — all in one place.</p>
        </div>
        <div className="home-live-pill"><i /> READY</div>
      </header>

      <section className="hero-card">
        <div className="hero-copy">
          <span className="hero-kicker"><span className="kicker-spark">✦</span> YOUR PERSONAL AI SPACE</span>
          <h2>Make room<br /><em>for what’s next.</em></h2>
          <p>One calm place to think, create, organize and move ideas forward.</p>
          <div className="hero-actions">
            <button className="btn btn-primary hero-cta" onClick={() => onNavigate("chat")}>
              Start a conversation <NeuroIcon name="arrow" size="sm" tone="violet" />
            </button>
            <button className="hero-secondary" onClick={() => onNavigate("providers")}>Configure AI <span>↗</span></button>
          </div>
          <div className="hero-provider">
            <span className="provider-status"><i /></span>
            <span>{provider?.name ?? "Demo provider"}</span>
            <b>·</b>
            <span className="provider-model">{provider?.model ?? "offline mode"}</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-grid" />
          <div className="orbital orbital-one" />
          <div className="orbital orbital-two" />
          <div className="orbital orbital-three" />
          <div className="aurora-orb"><span className="orb-core" /><i className="orb-glint" /></div>
          <div className="orb-node node-a" /><div className="orb-node node-b" /><div className="orb-node node-c" />
          <div className="art-label"><span>ND / 01</span><i /> INTELLIGENCE CORE</div>
        </div>
        <div className="hero-bottom-line" />
      </section>

      <section className="stat-row" aria-label="Workspace overview">
        <div className="stat-item"><span className="stat-icon stat-violet"><NeuroIcon name="chat" size="sm" /></span><span><strong>{ws.conversations.length}</strong><small>Conversations</small></span></div>
        <div className="stat-item"><span className="stat-icon stat-cyan"><NeuroIcon name="layers" size="sm" tone="cyan" /></span><span><strong>{ws.projects.length}</strong><small>Projects</small></span></div>
        <div className="stat-item"><span className="stat-icon stat-mint"><NeuroIcon name="brain" size="sm" tone="mint" /></span><span><strong>{totalMessages}</strong><small>Messages</small></span></div>
      </section>

      <section className="section-block">
        <div className="section-heading"><div><span className="eyebrow">GET INTO THE FLOW</span><h2>What would you like to do?</h2></div></div>
        <div className="action-grid">
          {ACTIONS.map((action, index) => (
            <button key={action.tab} className={`action-card action-${index + 1}`} onClick={() => onNavigate(action.tab)}>
              <NeuroIcon name={action.icon} tone={action.tone} size="lg" />
              <span className="action-text"><strong>{action.label}</strong><small>{action.detail}</small></span>
              <span className="action-arrow">↗</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section-block dashboard-columns">
        <div className="dashboard-panel">
          <div className="panel-heading"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2>Recent chats</h2></div><button onClick={() => onNavigate("chat")}>All chats <span>→</span></button></div>
          {convs.length > 0 ? <div className="recent-list">{convs.map((c) => (
            <button key={c.id} className="recent-item" onClick={() => { ws.setActiveConversation(c.id); onNavigate("chat"); }}>
              <span className="recent-icon"><NeuroIcon name="chat" size="sm" tone="violet" /></span>
              <span className="recent-copy"><strong>{c.title || "Untitled conversation"}</strong><small>{c.messages.length} messages · {new Date(c.updatedAt).toLocaleDateString()}</small></span>
              <span className="recent-arrow">↗</span>
            </button>
          ))}</div> : <div className="empty-state"><span className="empty-orbit">✦</span><strong>Your next idea starts here.</strong><small>Start a chat and your recent work will appear here.</small><button onClick={() => onNavigate("chat")}>Create first chat <span>→</span></button></div>}
        </div>

        <div className="dashboard-panel project-panel">
          <div className="panel-heading"><div><span className="eyebrow">YOUR FOCUS AREAS</span><h2>Projects</h2></div><button onClick={() => onNavigate("projects")}>View all <span>→</span></button></div>
          {projects.length > 0 ? <div className="project-mini-list">{projects.map((project, index) => (
            <button key={project.id} className="project-mini" onClick={() => onNavigate("projects")}>
              <span className={`project-mark project-mark-${index + 1}`}>{project.icon === "folder" ? "📁" : project.icon || "✦"}</span>
              <span><strong>{project.name}</strong><small>{project.description || "A space for your next big thing"}</small></span>
              <span className="recent-arrow">↗</span>
            </button>
          ))}</div> : <div className="empty-state compact-empty"><span className="empty-orbit">◇</span><strong>Give your ideas a home.</strong><small>Create a project to keep related chats and notes together.</small><button onClick={() => onNavigate("projects")}>Create a project <span>→</span></button></div>}
        </div>
      </section>

      <footer className="home-footer"><span>NEURODESK / AURORA STUDIO</span><span>BUILT FOR CLEARER THINKING <i>✦</i></span></footer>
    </div>
  );
}
