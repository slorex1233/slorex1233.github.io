"use client";

import { useRef, useState } from "react";
import type { useWorkspace as UseWorkspace } from "@/lib/useWorkspace";
import { parseBackup } from "@/lib/storage";
import type { BackupData } from "@/lib/types";

type WS = ReturnType<typeof UseWorkspace>;

function backupCounts(backup: BackupData) {
  return {
    conversations: backup.state.conversations.length,
    projects: backup.state.projects.length,
    notes: backup.state.notes.length,
    memory: backup.state.memory.length,
    providers: backup.state.providers.length,
    prompts: backup.state.prompts.length,
    tools: backup.state.tools.length,
  };
}

export function BackupView({ ws }: { ws: WS }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importText, setImportText] = useState("");
  const [preview, setPreview] = useState<BackupData | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const exportData = () => {
    try {
      const json = JSON.stringify(ws.exportAll(), null, 2);
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `neurodesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
      setStatus("Backup exported. Keep the file somewhere safe.");
    } catch (error) {
      setStatus(`Export failed: ${(error as Error).message}`);
    }
  };

  const inspectImport = (raw: string) => {
    try {
      const parsed = parseBackup(raw);
      setPreview(parsed);
      setStatus("Backup verified. Review its contents before restoring.");
    } catch (error) {
      setPreview(null);
      setStatus(`Backup rejected: ${(error as Error).message}`);
    }
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setPreview(null);
      setStatus("This backup is larger than the 25 MB import limit.");
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      setImportText(text);
      inspectImport(text);
    } catch (error) {
      setPreview(null);
      setStatus(`Could not read the file: ${(error as Error).message}`);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const restore = (overwrite: boolean) => {
    if (!preview) return;
    if (overwrite && !window.confirm("Replace the current NeuroDesk workspace with this backup? Export a backup of the current workspace first if you may need it.")) {
      return;
    }
    try {
      ws.importBackup(preview, overwrite);
      setStatus(overwrite ? "Workspace restored from backup." : "Backup merged. Existing items were preserved.");
      setPreview(null);
      setImportText("");
    } catch (error) {
      setStatus(`Restore failed: ${(error as Error).message}`);
    }
  };

  const counts = preview ? backupCounts(preview) : null;

  return (
    <div className="view-pane nd-fade-in">
      <header className="mb-4">
        <h1 className="text-xl font-bold">Backup & Restore</h1>
        <p className="mt-1 text-sm text-[var(--nd-text-muted)]">Protect your workspace before major changes or moving devices.</p>
      </header>

      <div className="space-y-4">
        <section className="glass-card p-4" aria-labelledby="backup-export-title">
          <h2 id="backup-export-title" className="mb-2 font-semibold">Export workspace</h2>
          <p className="mb-3 text-sm text-[var(--nd-text-muted)]">
            Save conversations, providers, memory, projects, prompts, notes, tools and settings in a versioned JSON file.
          </p>
          <button type="button" onClick={exportData} className="btn btn-primary">Download backup</button>
          <p className="mt-3 text-xs text-[var(--nd-text-muted)]">API keys are excluded by default. Never share a backup that contains credentials.</p>
        </section>

        <section className="glass-card p-4" aria-labelledby="backup-import-title">
          <h2 id="backup-import-title" className="mb-2 font-semibold">Import a backup</h2>
          <p className="mb-3 text-sm text-[var(--nd-text-muted)]">Choose a NeuroDesk JSON backup or paste its contents. The file is validated before any data is changed.</p>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="nd-input mb-3"
            aria-label="Choose NeuroDesk backup file"
            disabled={busy}
            onChange={(event) => void handleFile(event.currentTarget.files?.[0])}
          />
          <textarea
            value={importText}
            onChange={(event) => {
              setImportText(event.target.value);
              setPreview(null);
            }}
            placeholder="Or paste backup JSON here…"
            className="nd-input mb-3 min-h-[120px]"
            spellCheck={false}
          />
          <button type="button" onClick={() => inspectImport(importText)} disabled={!importText.trim() || busy} className="btn btn-ghost">Validate backup</button>
        </section>

        {preview && counts && (
          <section className="glass-card p-4" aria-live="polite">
            <h2 className="font-semibold">Backup verified</h2>
            <p className="mt-1 text-xs text-[var(--nd-text-muted)]">Version {preview.version} · {new Date(preview.exportedAt).toLocaleString()}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {Object.entries(counts).map(([label, count]) => (
                <div key={label} className="rounded-xl bg-white/[.035] px-3 py-2">
                  <strong className="tabular-nums">{count}</strong>
                  <span className="ml-2 capitalize text-[var(--nd-text-muted)]">{label}</span>
                </div>
              ))}
            </div>
            {preview.includeSecrets && <p className="mt-3 text-xs text-amber-300">This backup declares that it contains API credentials. Import it only on a device you control.</p>}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button type="button" onClick={() => restore(false)} className="btn btn-primary">Merge into workspace</button>
              <button type="button" onClick={() => restore(true)} className="btn btn-ghost">Replace workspace…</button>
            </div>
          </section>
        )}

        {status && <div role="status" className="glass-card p-3 text-sm text-[var(--nd-accent)]">{status}</div>}
      </div>
    </div>
  );
}
