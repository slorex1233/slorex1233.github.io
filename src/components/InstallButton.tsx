"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallButton() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const isStandalone = () => {
      const displayMode = window.matchMedia?.("(display-mode: standalone)").matches ?? false;
      const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
      return displayMode || iosStandalone;
    };

    setInstalled(isStandalone());

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
      setMessage(null);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
      setMessage("NeuroDesk was installed successfully.");
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!installEvent) return;
    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      setMessage(choice.outcome === "accepted" ? "Installation accepted. Follow the browser prompt to finish." : "Installation was dismissed. You can install later from the browser menu.");
    } catch {
      setMessage("The browser could not open its install prompt. Use the browser menu and choose Install app or Add to Home screen.");
    } finally {
      setInstallEvent(null);
    }
  };

  if (installed) {
    return <p className="text-sm text-[var(--nd-text-muted)]" role="status">NeuroDesk is installed on this device.</p>;
  }

  return (
    <div className="space-y-2">
      {installEvent ? (
        <button type="button" onClick={() => void install()} className="btn btn-primary w-full">Install NeuroDesk</button>
      ) : (
        <p className="text-sm text-[var(--nd-text-muted)]">Open the browser menu and choose “Install app” or “Add to Home screen”.</p>
      )}
      {message && <p className="text-xs text-[var(--nd-text-muted)]" role="status">{message}</p>}
    </div>
  );
}
