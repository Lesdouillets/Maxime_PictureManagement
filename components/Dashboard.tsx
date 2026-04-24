"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MatchSimulator } from "@/components/MatchSimulator";
import { MatchCard } from "@/components/MatchCard";
import { ResolutionDebug } from "@/components/ResolutionDebug";
import { buildEventKey } from "@/lib/resolver";
import type { MatchContext, ResolutionResult } from "@/lib/types";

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

function withKey(ctx: MatchContext): MatchContext {
  return { ...ctx, event_key: buildEventKey(ctx) };
}

export function Dashboard() {
  const [ctx, setCtx] = useState<MatchContext>(DEFAULT_CTX);
  const [result, setResult] = useState<ResolutionResult | null>(null);
  const [loading, setLoading] = useState(false);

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

  const resolvedCtx = useMemo(() => withKey(ctx), [ctx]);

  const resolve = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/resolve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(resolvedCtx),
      });
      const data = (await res.json()) as ResolutionResult;
      setResult(data);
    } finally {
      setLoading(false);
    }
  }, [resolvedCtx]);

  useEffect(() => {
    const t = setTimeout(resolve, 200);
    return () => clearTimeout(t);
  }, [resolve]);

  async function forceOverride(imageId: string) {
    await fetch("/api/overrides", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event_key: resolvedCtx.event_key, image_id: imageId }),
    });
    await resolve();
  }

  async function clearOverride() {
    await fetch(`/api/overrides?event_key=${encodeURIComponent(resolvedCtx.event_key)}`, {
      method: "DELETE",
    });
    await resolve();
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
          image={result?.chosen ?? null}
          ctx={resolvedCtx}
          overridden={result?.overridden ?? false}
        />
      </div>
      <div className="lg:col-span-4">
        <ResolutionDebug
          result={result}
          loading={loading}
          hasOverride={result?.overridden ?? false}
          onOverride={forceOverride}
          onRemoveOverride={clearOverride}
        />
      </div>
    </div>
  );
}
