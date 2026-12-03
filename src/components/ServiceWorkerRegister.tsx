"use client";

import { useEffect } from "react";

/** Registers the offline service worker (production only, to keep dev reloads sane). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Registration can fail on insecure origins; the app still works online.
    });
  }, []);
  return null;
}
