"use client";

import { useState } from "react";
import type { useWorkspace as UseWorkspace } from "@/lib/useWorkspace";
import { PROVIDER_TEMPLATES } from "@/lib/types";

type WS = ReturnType<typeof UseWorkspace>;

export function ProvidersView({ ws }: { ws: WS }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const open = ws.providers.find((p) => p.id === openId);

  // Use a local approach: create provider config directly
  const createProvider = (template?: any) => {
    const id = "prov_" + Date.now().toString(36);
    const cfg = template
      ? { ...template, id, apiKey: "", createdAt: Date.now(), updatedAt: Date.now() }
      : {
          id,
          name: "New provider",
          type: "custom" as const,
          endpoint: "https://api.openai.com/v1/chat/completions",
          model: "gpt-4o-mini",
          models: [] as string[],
          apiKey: "",
          timeout: 30000,
          enabled: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
    ws.addProvider(cfg as any);
    setOpenId(id);
  };

  if (open) {
    return (
      <div className="view-pane nd-fade-in">
        <header className="mb-4 flex items-center justify-between">
          <button onClick={() => setOpenId(null)} className="text-sm text-[var(--nd-primary)]">‹ Back</button>
          <button
            onClick={() => { if (window.confirm(`Delete provider “${open.name}”? Its saved API key will also be removed.`)) { ws.removeProvider(open.id); setOpenId(null); } }}
            className="text-sm text-red-400"
          >
            Delete
          </button>
        </header>
        <div className="space-y-4">
          <input
            value={open.name}
            onChange={(e) => ws.saveProvider({ ...open, name: e.target.value })}
            className="nd-input text-xl font-bold"
            placeholder="Provider name"
          />
          <select
            value={open.type}
            onChange={(e) => ws.saveProvider({ ...open, type: e.target.value as any })}
            className="nd-input"
          >
            <option value="demo">Demo (on-device)</option>
            <option value="custom">OpenAI-compatible</option>
          </select>
          {open.type === "custom" && (
            <>
              <input
                value={open.endpoint || ""}
                onChange={(e) => ws.saveProvider({ ...open, endpoint: e.target.value })}
                placeholder="Endpoint URL"
                className="nd-input"
              />
              <select
                value={open.model}
                onChange={(e) => ws.saveProvider({ ...open, model: e.target.value })}
                className="nd-input"
              >
                {open.models.length > 0 ? (
                  open.models.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))
                ) : (
                  <option value={open.model}>{open.model}</option>
                )}
              </select>
              <input
                value={open.model}
                onChange={(e) => ws.saveProvider({ ...open, model: e.target.value })}
                placeholder="Or type a custom model name"
                className="nd-input"
              />
              <input
                type="password"
                value={open.apiKey || ""}
                onChange={(e) => ws.saveProvider({ ...open, apiKey: e.target.value })}
                placeholder="API key"
                className="nd-input"
              />
            </>
          )}
          <div className="flex gap-2">
            <button
              disabled={testing}
              onClick={async () => {
                setTesting(true);
                setTestResult(null);
                const r = await ws.testProvider(open);
                setTestResult(r.ok ? "✓ " + r.message : "✗ " + r.message);
                setTesting(false);
              }}
              className="btn btn-primary"
            >
              {testing ? "Testing…" : "Test connection"}
            </button>
            <button
              onClick={() => ws.saveProvider({ ...open, enabled: !open.enabled })}
              className="btn btn-ghost"
            >
              {open.enabled ? "Disable" : "Enable"}
            </button>
          </div>
          {testResult && (
            <div className="glass-card p-3 text-sm">{testResult}</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="view-pane nd-fade-in">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">AI Providers</h1>
        <button onClick={() => createProvider()} className="btn btn-primary text-sm">
          + Custom
        </button>
      </header>

      <div className="mb-4">
        <p className="mb-2 text-xs text-[var(--nd-text-muted)]">Quick add from template:</p>
        <div className="flex flex-wrap gap-2">
          {PROVIDER_TEMPLATES.map((t) => (
            <button
              key={t.name}
              onClick={() => createProvider(t)}
              className="rounded-full bg-[var(--nd-surface-2)] px-3 py-1 text-xs text-[var(--nd-text-soft)] hover:bg-[var(--nd-primary-soft)] hover:text-[var(--nd-primary)]"
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        {ws.providers.length === 0 && (
          <p className="mt-8 text-center text-sm text-[var(--nd-text-muted)]">No providers.</p>
        )}
        {ws.providers.map((p) => (
          <button
            key={p.id}
            onClick={() => setOpenId(p.id)}
            className="glass-card flex w-full items-center gap-3 p-3 text-left transition-transform hover:scale-[1.01]"
          >
            <span className="text-2xl">{p.type === "demo" ? "🤖" : "🔌"}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{p.name}</div>
              <div className="truncate text-xs text-[var(--nd-text-muted)]">
                {p.type} · {p.model} {p.enabled ? "" : "(disabled)"}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
