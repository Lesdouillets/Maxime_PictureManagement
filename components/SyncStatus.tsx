"use client";

import { useStore } from "@/lib/store";
import { clearToken } from "@/lib/gitSync";

export function SyncStatus() {
  const { status, source, lastError } = useStore();

  function logout() {
    if (!confirm("Déconnecter ton token GitHub ?")) return;
    clearToken();
    window.location.reload();
  }

  const label =
    status === "syncing"
      ? "Commit en cours..."
      : status === "loading"
      ? "Chargement..."
      : status === "error"
      ? "Erreur sync"
      : source === "api"
      ? "Sync Git OK"
      : source === "static"
      ? "Lecture statique"
      : "Prêt";

  const color =
    status === "error"
      ? "bg-red-500/30 text-red-200 border-red-500/60"
      : status === "syncing" || status === "loading"
      ? "bg-amber-500/20 text-amber-200 border-amber-500/50"
      : source === "api"
      ? "bg-emerald-500/20 text-emerald-200 border-emerald-500/50"
      : "bg-slate-700/40 text-slate-200 border-slate-600/60";

  return (
    <div className="flex items-center gap-2">
      <span
        title={lastError ?? undefined}
        className={`chip border ${color}`}
      >
        {label}
      </span>
      <button
        className="btn-secondary text-xs py-1 px-2"
        onClick={logout}
        title="Retirer le token GitHub"
      >
        Déconnexion
      </button>
    </div>
  );
}
