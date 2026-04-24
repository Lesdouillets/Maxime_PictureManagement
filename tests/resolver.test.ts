import { describe, expect, it } from "vitest";
import { resolve, buildEventKey } from "@/lib/resolver";
import type { ImageRecord, MatchContext } from "@/lib/types";

function mkImage(id: string, alt: string, tags: { kind: any; value: string; weight?: number }[]): ImageRecord {
  return {
    id,
    storage_path: `/uploads/${id}.jpg`,
    alt_text: alt,
    created_at: new Date().toISOString(),
    tags: tags.map((t, i) => ({
      tag: { id: `${id}-t${i}`, kind: t.kind, value: t.value },
      weight: t.weight ?? 1,
    })),
  };
}

function baseCtx(overrides: Partial<MatchContext> = {}): MatchContext {
  const ctx: MatchContext = {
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
    ...overrides,
  };
  ctx.event_key = buildEventKey(ctx);
  return ctx;
}

const FR_FLAG = mkImage("fr-flag", "FR flag", [
  { kind: "country", value: "FR", weight: 3 },
  { kind: "team", value: "France" },
  { kind: "sport", value: "football" },
]);
const PT_FLAG = mkImage("pt-flag", "PT flag", [
  { kind: "country", value: "PT", weight: 3 },
  { kind: "team", value: "Portugal" },
  { kind: "sport", value: "football" },
]);
const MBAPPE = mkImage("mbappe", "Mbappé", [
  { kind: "player", value: "Mbappé", weight: 3 },
  { kind: "team", value: "France", weight: 2 },
  { kind: "country", value: "FR" },
  { kind: "sport", value: "football" },
]);
const RONALDO = mkImage("ronaldo", "Ronaldo", [
  { kind: "player", value: "Ronaldo", weight: 3 },
  { kind: "team", value: "Portugal", weight: 2 },
  { kind: "country", value: "PT" },
  { kind: "sport", value: "football" },
]);
const EURO = mkImage("euro", "Euro 2028", [
  { kind: "competition", value: "Euro 2028", weight: 3 },
  { kind: "sport", value: "football" },
  { kind: "generic", value: "competition" },
]);

const POOL = [FR_FLAG, PT_FLAG, MBAPPE, RONALDO, EURO];

describe("resolver", () => {
  it("prefers user_country=FR content", () => {
    const r = resolve(baseCtx({ user_country: "FR" }), POOL);
    expect(r.chosen?.id).toBe("mbappe"); // joueur vedette FR (plus boosts pays + équipe)
    expect(r.candidates[0].reasons.join(" ")).toMatch(/Pays utilisateur/);
  });

  it("switches to PT content when user_country=PT", () => {
    const r = resolve(baseCtx({ user_country: "PT" }), POOL);
    expect(r.chosen?.id).toBe("ronaldo");
  });

  it("excludes players who are not starters", () => {
    const ctx = baseCtx({
      user_country: "FR",
      home_players: [
        { name: "Mbappé", odd: 2.5, isStarter: false }, // non titulaire
        { name: "Griezmann", odd: 3.0, isStarter: true },
      ],
    });
    const r = resolve(ctx, POOL);
    expect(r.chosen?.id).not.toBe("mbappe");
  });

  it("applies override regardless of scoring", () => {
    const ctx = baseCtx({ user_country: "FR" });
    const r = resolve(ctx, POOL, RONALDO);
    expect(r.chosen?.id).toBe("ronaldo");
    expect(r.overridden).toBe(true);
  });

  it("boosts current leader side", () => {
    const ctx = baseCtx({ user_country: "", current_leader: "away" });
    const r = resolve(ctx, POOL);
    // Avec leader=away et pas de user_country, le Portugal remonte
    expect(["ronaldo", "pt-flag"]).toContain(r.chosen?.id);
  });
});
