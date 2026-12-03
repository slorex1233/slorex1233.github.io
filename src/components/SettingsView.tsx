"use client";

import { useState } from "react";
import type { useWorkspace as UseWorkspace } from "@/lib/useWorkspace";
import { BackupView } from "./BackupView";
import { InstallButton } from "./InstallButton";

type WS = ReturnType<typeof UseWorkspace>;

export function SettingsView({ ws, onNavigate }: { ws: WS; onNavigate: (t: any) => void }) {
  const s = ws.settings;
  const [showBackup, setShowBackup] = useState(false);

  const patch = (p: Partial<typeof s>) => ws.saveSettings(p);

  return (
    <div className="view-pane nd-fade-in">
      <header className="mb-4">
        <h1 className="text-xl font-bold">Settings</h1>
      </header>

      <div className="space-y-4">
        {/* Appearance */}
        <section className="glass-card p-4 space-y-3">
          <h2 className="font-semibold">Appearance</h2>
          <label className="block text-sm">
            Performance mode
            <select
              value={s.perfMode}
              onChange={(e) => patch({ perfMode: e.target.value as any })}
              className="nd-input mt-1"
            >
              <option value="ultimate">Ultimate (max effects)</option>
              <option value="balanced">Balanced</option>
              <option value="performance">Performance (smooth)</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={s.reducedMotion}
              onChange={(e) => patch({ reducedMotion: e.target.checked })}
            />
            Reduced motion
          </label>
          <label className="block text-sm">
            Accent color
            <input
              type="color"
              value={s.accentColor}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="mt-1 h-10 w-full"
            />
          </label>
          <div className="settings-effects">
            <div className="settings-section-label">VISUAL EFFECTS</div>
            <EffectSlider label="Glass depth" value={s.glassIntensity} onChange={(value) => patch({ glassIntensity: value })} />
            <EffectSlider label="Background blur" value={s.blurIntensity} onChange={(value) => patch({ blurIntensity: value })} />
            <EffectSlider label="Ambient glow" value={s.glowIntensity} onChange={(value) => patch({ glowIntensity: value })} />
            <EffectSlider label="Animation speed" value={s.animationSpeed} onChange={(value) => patch({ animationSpeed: value })} />
            <EffectSlider label="Motion intensity" value={s.animationIntensity} onChange={(value) => patch({ animationIntensity: value })} />
          </div>
        </section>

        {/* AI */}
        <section className="glass-card p-4 space-y-3">
          <h2 className="font-semibold">AI</h2>
          <label className="block text-sm">
            Default provider
            <select
              value={s.defaultProviderId || ""}
              onChange={(e) => patch({ defaultProviderId: e.target.value || null })}
              className="nd-input mt-1"
            >
              {ws.providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            Context limit (messages)
            <input
              type="number"
              value={s.contextLimit}
              onChange={(e) => patch({ contextLimit: Number(e.target.value) || 50 })}
              className="nd-input mt-1"
              min={5}
              max={100}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={s.streaming}
              onChange={(e) => patch({ streaming: e.target.checked })}
            />
            Stream responses
          </label>
          <label className="block text-sm">
            System instructions
            <textarea
              value={s.systemInstructions}
              onChange={(e) => patch({ systemInstructions: e.target.value })}
              className="nd-input mt-1 min-h-[80px]"
              placeholder="Instructions prepended to every chat…"
            />
          </label>
        </section>

        {/* Privacy */}
        <section className="glass-card p-4 space-y-3">
          <h2 className="font-semibold">Privacy</h2>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={s.warnAboutClientStorage}
              onChange={(e) => patch({ warnAboutClientStorage: e.target.checked })}
            />
            Warn about client-side key storage
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={s.includeKeysInExport}
              onChange={(e) => patch({ includeKeysInExport: e.target.checked })}
            />
            Include API keys in backups (not recommended)
          </label>
        </section>

        {/* Install */}
        <section className="glass-card p-4 space-y-3">
          <h2 className="font-semibold">Install NeuroDesk</h2>
          <p className="text-sm text-[var(--nd-text-muted)]">Add the workspace to your home screen for a standalone app-like experience.</p>
          <InstallButton />
        </section>

        {/* Data / backup */}
        <section className="glass-card p-4 space-y-3">
          <h2 className="font-semibold">Data</h2>
          <button onClick={() => setShowBackup(!showBackup)} className="btn btn-ghost w-full">
            {showBackup ? "Hide" : "Open"} Backup & Restore
          </button>
          {showBackup && <BackupView ws={ws} />}
        </section>

        {/* Providers link */}
        <section className="glass-card p-4">
          <button onClick={() => onNavigate("providers" as any)} className="btn btn-ghost w-full">
            Manage AI providers
          </button>
        </section>
      </div>
    </div>
  );
}


function EffectSlider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const safeValue = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 70));
  return (
    <label className="effect-slider-row">
      <span className="effect-slider-title"><span>{label}</span><strong>{Math.round(safeValue)}%</strong></span>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={safeValue}
        onChange={(event) => onChange(Number(event.target.value))}
        className="effect-slider"
      />
    </label>
  );
}
