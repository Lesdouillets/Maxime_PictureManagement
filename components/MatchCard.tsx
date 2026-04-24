"use client";

import { assetUrl } from "@/lib/config";
import type { ImageRecord, MatchContext } from "@/lib/types";

interface Props {
  image: ImageRecord | null;
  ctx: MatchContext;
  overridden: boolean;
}

export function MatchCard({ image, ctx, overridden }: Props) {
  return (
    <div className="panel p-0 overflow-hidden">
      <div className="aspect-video bg-slate-950 relative">
        {image ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetUrl(image.storage_path)}
              alt={image.alt_text ?? ""}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-2 right-2">
              <span
                className={`chip ${
                  overridden
                    ? "bg-amber-500/90 text-slate-950"
                    : "bg-cyan-500/90 text-slate-950"
                }`}
              >
                {overridden ? "OVERRIDE" : "AUTO"}
              </span>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-slate-500 text-sm">
            Aucune image candidate.
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="text-xs text-slate-400">{ctx.competition || "—"}</div>
        <div className="text-lg font-semibold">
          {ctx.home_team || "?"} <span className="text-slate-500">vs</span>{" "}
          {ctx.away_team || "?"}
        </div>
        <div className="flex items-center gap-3 mt-2 text-sm">
          <div className="flex-1 bg-slate-800 rounded p-2">
            <div className="text-xs text-slate-400">{ctx.home_team || "Domicile"}</div>
            <div className="font-mono text-emerald-300">{ctx.home_odd.toFixed(2)}</div>
          </div>
          <div className="flex-1 bg-slate-800 rounded p-2">
            <div className="text-xs text-slate-400">{ctx.away_team || "Extérieur"}</div>
            <div className="font-mono text-emerald-300">{ctx.away_odd.toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
