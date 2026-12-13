"use client";

import { useEffect, useState } from "react";
import { CloudOff, Smartphone } from "lucide-react";

/**
 * Keeps a copy of the staff page on the phone (service worker, scope /c/) and
 * says so; when the phone is offline, says which saved copy is shown.
 */
export function StaffOffline({ ready, banner, locale }: { ready: string; banner: string; locale: string }) {
  const [state, setState] = useState<{ offline: boolean; saved: string | null; cached: boolean }>({ offline: false, saved: null, cached: false });

  useEffect(() => {
    const key = `hazledger-staff-saved:${location.pathname}`;
    const update = () => {
      const offline = !navigator.onLine;
      if (!offline) localStorage.setItem(key, new Date().toISOString());
      setState((s) => ({ ...s, offline, saved: localStorage.getItem(key) }));
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/staff-sw.js", { scope: "/c/" })
        .then(() => navigator.serviceWorker.ready)
        .then(() => setState((s) => ({ ...s, cached: true })))
        .catch(() => {});
    }
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (state.offline) {
    const date = state.saved ? new Date(state.saved).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }) : "—";
    return (
      <p role="status" className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <CloudOff className="mt-0.5 size-4 shrink-0" />
        {banner.replace("{date}", date)}
      </p>
    );
  }
  if (state.cached) {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
        <Smartphone className="size-3.5" />
        {ready}
      </p>
    );
  }
  return null;
}
