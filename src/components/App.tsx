"use client";

import { useState } from "react";
import { useWorkspace } from "@/lib/useWorkspace";
import { BottomNav, type Tab } from "./BottomNav";
import { ChatView } from "./ChatView";
import { NotesView } from "./NotesView";
import { SettingsView } from "./SettingsView";
import { AIHub } from "./AIHub";
import { MemoryView } from "./MemoryView";
import { ProjectsView } from "./ProjectsView";
import { ToolsView } from "./ToolsView";
import { PromptsView } from "./PromptsView";
import { ProvidersView } from "./ProvidersView";
import { BackupView } from "./BackupView";

export function App() {
  const ws = useWorkspace();
  const [tab, setTab] = useState<Tab>("hub");
  const clamp = (value: number, fallback = 70) => Math.max(0, Math.min(100, Number.isFinite(value) ? value : fallback));
  const glass = clamp(ws.settings.glassIntensity);
  const blur = clamp(ws.settings.blurIntensity);
  const glow = clamp(ws.settings.glowIntensity);
  const motionSpeed = clamp(ws.settings.animationSpeed);
  const motionIntensity = clamp(ws.settings.animationIntensity);

  if (!ws.ready) {
    return (
      <div className="loading-screen">
        <div className="loading-orb"><span /><i /><b /></div>
        <p>Preparing your workspace</p>
        <small>NEURODESK · AURORA STUDIO</small>
      </div>
    );
  }

  return (
    <div
      className="app-shell"
      data-perf-mode={ws.settings.perfMode}
      data-reduced-motion={ws.settings.reducedMotion ? "true" : "false"}
      style={{
        "--nd-primary": ws.settings.accentColor || "#a58bff",
        "--nd-blur-user": `${Math.round(blur * 0.16)}px`,
        "--nd-glass-alpha": (0.55 + glass * 0.0035).toFixed(2),
        "--nd-glow-primary": (0.46 * glow / 100).toFixed(2),
        "--nd-glow-secondary": (0.32 * glow / 100).toFixed(2),
        "--nd-float-distance": `${(2 + motionIntensity * 0.04).toFixed(1)}px`,
        "--nd-orbit-duration": `${Math.round(26000 - motionSpeed * 160)}ms`,
        "--nd-drift-duration": `${Math.round(12000 - motionSpeed * 60)}ms`,
        "--nd-transition": `${Math.round(300 - motionSpeed * 1.5)}ms cubic-bezier(.2,.8,.2,1)`,
        "--nd-transition-spring": `${Math.round(520 - motionSpeed * 2)}ms cubic-bezier(.16,1,.3,1)`,
      } as React.CSSProperties}
    >
      <header className="app-topbar safe-top">
        <div className="brand-lockup">
          <div className="brand-emblem" aria-hidden="true"><span /><i /></div>
          <div className="brand-wordmark">
            <strong>NEURODESK</strong>
            <span>PERSONAL AI STUDIO</span>
          </div>
        </div>
        <div className="topbar-meta">
          <span className="system-indicator"><i /> LOCAL WORKSPACE</span>
          <button className="topbar-avatar" onClick={() => setTab("settings")} aria-label="Open settings">N</button>
        </div>
      </header>

      <main className="app-main">
        {tab === "hub" && <AIHub ws={ws} onNavigate={setTab} />}
        {tab === "chat" && <ChatView ws={ws} onNavigate={setTab} />}
        {tab === "tools" && <ToolsView ws={ws} />}
        {tab === "memory" && <MemoryView ws={ws} />}
        {tab === "projects" && <ProjectsView ws={ws} />}
        {tab === "prompts" && <PromptsView ws={ws} />}
        {tab === "notes" && <NotesView ws={ws} />}
        {tab === "settings" && <SettingsView ws={ws} onNavigate={setTab} />}
        {tab === "providers" && <ProvidersView ws={ws} />}
        {tab === "backup" && <BackupView ws={ws} />}
      </main>

      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}
