"use client";

import type { MatchContext, Player } from "@/lib/types";

interface Props {
  ctx: MatchContext;
  onChange: (next: MatchContext) => void;
}

function PlayerRow({
  player,
  onChange,
}: {
  player: Player;
  onChange: (p: Player) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        className="input flex-1"
        value={player.name}
        onChange={(e) => onChange({ ...player, name: e.target.value })}
        placeholder="Nom"
      />
      <input
        type="number"
        step="0.01"
        min={1}
        className="input w-20"
        value={player.odd}
        onChange={(e) => onChange({ ...player, odd: Number(e.target.value) || 0 })}
      />
      <label className="flex items-center gap-1 text-xs text-slate-300">
        <input
          type="checkbox"
          checked={player.isStarter}
          onChange={(e) => onChange({ ...player, isStarter: e.target.checked })}
        />
        titulaire
      </label>
    </div>
  );
}

export function MatchSimulator({ ctx, onChange }: Props) {
  function set<K extends keyof MatchContext>(key: K, value: MatchContext[K]) {
    onChange({ ...ctx, [key]: value });
  }

  function setPlayer(side: "home" | "away", index: number, p: Player) {
    const key = side === "home" ? "home_players" : "away_players";
    const list = [...ctx[key]];
    list[index] = p;
    onChange({ ...ctx, [key]: list });
  }

  return (
    <div className="panel space-y-4">
      <h2 className="font-semibold">Contexte match (simulateur)</h2>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Compétition</label>
          <input
            className="input"
            value={ctx.competition}
            onChange={(e) => set("competition", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Pays utilisateur (ISO)</label>
          <input
            className="input"
            value={ctx.user_country}
            onChange={(e) => set("user_country", e.target.value.toUpperCase())}
            placeholder="FR"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <fieldset className="space-y-2 border border-slate-800 rounded-md p-3">
          <legend className="px-1 text-xs text-slate-400">Équipe domicile</legend>
          <input
            className="input"
            value={ctx.home_team}
            onChange={(e) => set("home_team", e.target.value)}
            placeholder="France"
          />
          <div className="flex gap-2">
            <input
              className="input"
              value={ctx.home_country}
              onChange={(e) => set("home_country", e.target.value.toUpperCase())}
              placeholder="Pays (FR)"
            />
            <input
              type="number"
              step="0.01"
              min={1}
              className="input w-24"
              value={ctx.home_odd}
              onChange={(e) => set("home_odd", Number(e.target.value) || 0)}
            />
          </div>
          <div className="space-y-1">
            {ctx.home_players.map((p, i) => (
              <PlayerRow
                key={i}
                player={p}
                onChange={(next) => setPlayer("home", i, next)}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2 border border-slate-800 rounded-md p-3">
          <legend className="px-1 text-xs text-slate-400">Équipe extérieur</legend>
          <input
            className="input"
            value={ctx.away_team}
            onChange={(e) => set("away_team", e.target.value)}
            placeholder="Portugal"
          />
          <div className="flex gap-2">
            <input
              className="input"
              value={ctx.away_country}
              onChange={(e) => set("away_country", e.target.value.toUpperCase())}
              placeholder="Pays (PT)"
            />
            <input
              type="number"
              step="0.01"
              min={1}
              className="input w-24"
              value={ctx.away_odd}
              onChange={(e) => set("away_odd", Number(e.target.value) || 0)}
            />
          </div>
          <div className="space-y-1">
            {ctx.away_players.map((p, i) => (
              <PlayerRow
                key={i}
                player={p}
                onChange={(next) => setPlayer("away", i, next)}
              />
            ))}
          </div>
        </fieldset>
      </div>

      <div>
        <label className="label">Qui mène actuellement ?</label>
        <div className="flex gap-2">
          {([null, "home", "away"] as const).map((v) => (
            <button
              key={String(v)}
              type="button"
              onClick={() => set("current_leader", v)}
              className={`btn ${
                ctx.current_leader === v ? "bg-cyan-500 text-slate-950" : "bg-slate-800"
              }`}
            >
              {v === null ? "Aucun" : v === "home" ? "Domicile" : "Extérieur"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
