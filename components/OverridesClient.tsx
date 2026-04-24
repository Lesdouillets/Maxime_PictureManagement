"use client";

import { useMemo } from "react";
import { clearOverride } from "@/lib/clientRepo";
import { toImageRecord, useStore } from "@/lib/store";
import { assetUrl } from "@/lib/config";

export function OverridesClient() {
  const { state } = useStore();
  const rows = useMemo(
    () =>
      state.overrides
        .map((o) => ({ ...o, image: toImageRecord(state, o.image_id) }))
        .filter((r) => r.image)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [state]
  );

  async function remove(key: string) {
    await clearOverride(key);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Overrides actifs</h1>
      <p className="text-sm text-slate-400">
        Ces associations forcent une image précise pour une clé d&apos;événement donnée. Elles
        prennent le pas sur la résolution automatique.
      </p>

      <div className="panel">
        {rows.length === 0 ? (
          <p className="text-sm text-slate-400">Aucun override pour l&apos;instant.</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.event_key} className="flex items-center gap-3">
                <div className="w-32 aspect-video bg-slate-950 rounded overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={assetUrl(r.image!.storage_path)}
                    alt={r.image!.alt_text ?? ""}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-mono text-sm truncate">{r.event_key}</div>
                  <div className="text-xs text-slate-400 truncate">
                    → {r.image!.alt_text ?? r.image!.id} · depuis {r.created_at}
                  </div>
                </div>
                <button className="btn-danger" onClick={() => remove(r.event_key)}>
                  Retirer
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
