"use client";

import { useEffect } from "react";

/** Registers /sw.js in production builds only (avoids stale caches in dev). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Registration failure must never break the app; PWA is progressive.
    });
  }, []);

  return null;
}
