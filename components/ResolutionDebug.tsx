"use client";

import { TagChip } from "@/components/TagChip";
import { assetUrl } from "@/lib/config";
import type { ResolutionResult } from "@/lib/types";

interface Props {
  result: ResolutionResult | null;
  loading: boolean;
  hasOverride: boolean;
  onOverride: (imageId: string) => void;
  onRemoveOverride: () => void;
}

export function ResolutionDebug({
  result,
  loading,
  hasOverride,
  onOverride,
  onRemoveOverride,
}: Props) {
  return (
    <div className="panel space-y-3">
      <div className="flex items-center">
        <h2 className="font-semibold flex-1">Candidates (scoring)</h2>
        {hasOverride && (
          <button className="btn-danger" onClick={onRemoveOverride}>
            Retirer l&apos;override
          </button>
        )}
      </div>

      {loading && <p className="text-sm text-slate-400">Calcul...</p>}

      {result && !loading && (
        <>
          {result.candidates.length === 0 ? (
            <p className="text-sm text-slate-400">
              Aucune image ne score. Vérifie les tags (sport, country, joueurs titulaires).
            </p>
          ) : (
            <ul className="space-y-2">
              {result.candidates.slice(0, 8).map((c, idx) => {
                const isChosen = result.chosen?.id === c.image.id;
                return (
                  <li
                    key={c.image.id}
                    className={`border rounded-md p-2 flex gap-3 ${
                      isChosen ? "border-cyan-500 bg-cyan-500/5" : "border-slate-800"
                    }`}
                  >
                    <div className="w-24 aspect-video bg-slate-950 rounded overflow-hidden shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={assetUrl(c.image.storage_path)}
                        alt={c.image.alt_text ?? ""}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-slate-500">#{idx + 1}</span>
                        <span className="text-sm truncate flex-1">
                          {c.image.alt_text ?? c.image.id}
                        </span>
                        <span className="text-sm font-mono text-cyan-300">
                          {Number.isFinite(c.score) ? c.score : "∞"}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {c.image.tags.slice(0, 5).map(({ tag, weight }) => (
                          <TagChip key={tag.id} tag={tag} weight={weight} />
                        ))}
                      </div>
                      {c.reasons.length > 0 && (
                        <ul className="mt-1 text-xs text-slate-400 space-y-0.5">
                          {c.reasons.map((r, i) => (
                            <li key={i}>• {r}</li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-2">
                        {!isChosen || !result.overridden ? (
                          <button
                            className="btn-secondary text-xs py-1 px-2"
                            onClick={() => onOverride(c.image.id)}
                          >
                            Forcer cette image
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
