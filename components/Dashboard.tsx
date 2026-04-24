"use client";

import { useEffect, useMemo, useState } from "react";
import { MatchSimulator } from "@/components/MatchSimulator";
import { MatchCard } from "@/components/MatchCard";
import { ResolutionDebug } from "@/components/ResolutionDebug";
import { buildEventKey, resolve } from "@/lib/resolver";
import { allImageRecords, toImageRecord, useStore } from "@/lib/store";
import { clearOverride, setOverride } from "@/lib/clientRepo";
import type { MatchContext } from "@/lib/types";

const STORAGE_KEY = "picmgmt:ctx";

const DEFAULT_CTX: MatchContext = {
  sport: "football",
  competition: "Euro 2028",
  home_team: "France",
  away_team: "Portugal",
  home_country: "FR",
  away_country: "PT",
  home_odd: 1.8,
  away_odd: 4.2,
  home_players: [
    { name: "Mbappé", odd: 2.5, isStarter: true },
    { name: "Griezmann", odd: 3.0, isStarter: true },
  ],
  away_players: [
    { name: "Ronaldo", odd: 3.2, isStarter: true },
    { name: "B. Fernandes", odd: 4.5, isStarter: true },
  ],
  user_country: "FR",
  current_leader: null,
  event_key: "",
};

export function Dashboard() {
  const { state } = useStore();
  const [ctx, setCtx] = useState<MatchContext>(DEFAULT_CTX);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setCtx({ ...DEFAULT_CTX, ...JSON.parse(saved) });
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ctx));
    } catch {
      // ignore
    }
  }, [ctx]);

  const resolvedCtx = useMemo<MatchContext>(
    () => ({ ...ctx, event_key: buildEventKey(ctx) }),
    [ctx]
  );

  const result = useMemo(() => {
    const pool = allImageRecords(state);
    const overrideEntry = state.overrides.find((o) => o.event_key === resolvedCtx.event_key);
    const overrideImage = overrideEntry ? toImageRecord(state, overrideEntry.image_id) : null;
    return resolve(resolvedCtx, pool, overrideImage);
  }, [state, resolvedCtx]);

  async function forceOverride(imageId: string) {
    await setOverride(resolvedCtx.event_key, imageId);
  }

  async function removeOverride() {
    await clearOverride(resolvedCtx.event_key);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5">
        <MatchSimulator ctx={ctx} onChange={setCtx} />
        <div className="panel mt-4 text-xs font-mono text-slate-400">
          event_key : <span className="text-slate-200">{resolvedCtx.event_key}</span>
        </div>
      </div>
      <div className="lg:col-span-3 space-y-4">
        <MatchCard
          image={result.chosen}
          ctx={resolvedCtx}
          overridden={result.overridden}
        />
      </div>
      <div className="lg:col-span-4">
        <ResolutionDebug
          result={result}
          loading={false}
          hasOverride={result.overridden}
          onOverride={forceOverride}
          onRemoveOverride={removeOverride}
        />
      </div>
    </div>
  );
}
