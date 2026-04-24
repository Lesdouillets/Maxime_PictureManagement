import type {
  ImageRecord,
  MatchContext,
  Player,
  ResolutionResult,
  ScoredCandidate,
  Tag,
} from "@/lib/types";

export const SIGNAL_WEIGHTS = {
  USER_COUNTRY: 100,
  USER_COUNTRY_STAR_PLAYER: 60,
  USER_COUNTRY_TEAM: 40,
  CURRENT_LEADER: 30,
  GLOBAL_FAVORITE_TEAM: 20,
  COMPETITION_MATCH: 10,
  GENERIC_FALLBACK: 5,
};

interface DerivedCtx {
  userSide: "home" | "away" | null;
  favoriteSide: "home" | "away";
  userStarPlayer: Player | null;
  leaderSide: "home" | "away" | null;
}

function derive(ctx: MatchContext): DerivedCtx {
  const userSide: DerivedCtx["userSide"] =
    ctx.user_country && ctx.user_country === ctx.home_country
      ? "home"
      : ctx.user_country && ctx.user_country === ctx.away_country
      ? "away"
      : null;

  const favoriteSide: DerivedCtx["favoriteSide"] =
    ctx.home_odd <= ctx.away_odd ? "home" : "away";

  let userStarPlayer: Player | null = null;
  if (userSide) {
    const players = userSide === "home" ? ctx.home_players : ctx.away_players;
    const starters = players.filter((p) => p.isStarter);
    userStarPlayer = starters.sort((a, b) => a.odd - b.odd)[0] ?? null;
  }

  return { userSide, favoriteSide, userStarPlayer, leaderSide: ctx.current_leader };
}

function teamOfSide(ctx: MatchContext, side: "home" | "away"): string {
  return side === "home" ? ctx.home_team : ctx.away_team;
}

function countryOfSide(ctx: MatchContext, side: "home" | "away"): string {
  return side === "home" ? ctx.home_country : ctx.away_country;
}

function playersOfSide(ctx: MatchContext, side: "home" | "away"): Player[] {
  return side === "home" ? ctx.home_players : ctx.away_players;
}

function allPlayersInMatch(ctx: MatchContext): Player[] {
  return [...ctx.home_players, ...ctx.away_players];
}

function isTagMatch(tag: Tag, kind: Tag["kind"], value: string): boolean {
  if (tag.kind !== kind) return false;
  return tag.value.localeCompare(value, undefined, { sensitivity: "accent" }) === 0;
}

function imageHasAnyTag(image: ImageRecord, kind: Tag["kind"]): boolean {
  return image.tags.some((t) => t.tag.kind === kind);
}

function filterCandidates(pool: ImageRecord[], ctx: MatchContext): ImageRecord[] {
  const matchPlayerNames = new Set(
    allPlayersInMatch(ctx)
      .filter((p) => p.isStarter)
      .map((p) => p.name.toLowerCase())
  );

  return pool.filter((img) => {
    const sportTags = img.tags.filter((t) => t.tag.kind === "sport");
    if (sportTags.length > 0 && !sportTags.some((t) => isTagMatch(t.tag, "sport", ctx.sport))) {
      return false;
    }

    const playerTags = img.tags.filter((t) => t.tag.kind === "player");
    if (playerTags.length > 0) {
      const ok = playerTags.some((t) => matchPlayerNames.has(t.tag.value.toLowerCase()));
      if (!ok) return false;
    }
    return true;
  });
}

export function scoreImage(
  image: ImageRecord,
  ctx: MatchContext
): { score: number; reasons: string[] } {
  const d = derive(ctx);
  const reasons: string[] = [];
  let score = 0;

  const add = (label: string, delta: number, weight: number) => {
    const contrib = delta * weight;
    if (contrib === 0) return;
    score += contrib;
    reasons.push(`${label} (+${contrib})`);
  };

  for (const { tag, weight } of image.tags) {
    // Préférence nationale (pays utilisateur)
    if (ctx.user_country && isTagMatch(tag, "country", ctx.user_country)) {
      add(`Pays utilisateur (${ctx.user_country})`, SIGNAL_WEIGHTS.USER_COUNTRY, weight);
    }

    // Joueur vedette du côté user_country
    if (d.userStarPlayer && isTagMatch(tag, "player", d.userStarPlayer.name)) {
      add(
        `Joueur vedette user (${d.userStarPlayer.name})`,
        SIGNAL_WEIGHTS.USER_COUNTRY_STAR_PLAYER,
        weight
      );
    }

    // Équipe du côté user_country
    if (d.userSide && isTagMatch(tag, "team", teamOfSide(ctx, d.userSide))) {
      add(`Équipe user (${teamOfSide(ctx, d.userSide)})`, SIGNAL_WEIGHTS.USER_COUNTRY_TEAM, weight);
    }

    // Leader actuel (équipe ou joueur)
    if (d.leaderSide) {
      if (isTagMatch(tag, "team", teamOfSide(ctx, d.leaderSide))) {
        add(
          `Équipe qui mène (${teamOfSide(ctx, d.leaderSide)})`,
          SIGNAL_WEIGHTS.CURRENT_LEADER,
          weight
        );
      }
      const leaderPlayers = playersOfSide(ctx, d.leaderSide).filter((p) => p.isStarter);
      for (const p of leaderPlayers) {
        if (isTagMatch(tag, "player", p.name)) {
          add(`Joueur côté leader (${p.name})`, SIGNAL_WEIGHTS.CURRENT_LEADER, weight);
        }
      }
    }

    // Équipe favorite globale (plus basse cote)
    if (isTagMatch(tag, "team", teamOfSide(ctx, d.favoriteSide))) {
      add(
        `Équipe favorite (${teamOfSide(ctx, d.favoriteSide)})`,
        SIGNAL_WEIGHTS.GLOBAL_FAVORITE_TEAM,
        weight
      );
    }

    // Compétition
    if (ctx.competition && isTagMatch(tag, "competition", ctx.competition)) {
      add(`Compétition (${ctx.competition})`, SIGNAL_WEIGHTS.COMPETITION_MATCH, weight);
    }

    // Générique fallback
    if (tag.kind === "generic") {
      add(`Fallback générique (${tag.value})`, SIGNAL_WEIGHTS.GENERIC_FALLBACK, weight);
    }
  }

  // Petit boost si l'image contient un tag "country" de l'une des 2 équipes (même non user)
  if (!imageHasAnyTag(image, "country")) {
    // rien
  } else if (ctx.user_country === "") {
    const hasAnyMatchCountry = image.tags.some(
      (t) =>
        t.tag.kind === "country" &&
        (isTagMatch(t.tag, "country", ctx.home_country) ||
          isTagMatch(t.tag, "country", ctx.away_country))
    );
    if (hasAnyMatchCountry) {
      score += 5;
      reasons.push("Pays présent dans le match (+5)");
    }
  }

  return { score, reasons };
}

export function resolve(
  ctx: MatchContext,
  pool: ImageRecord[],
  overrideImage: ImageRecord | null = null
): ResolutionResult {
  if (overrideImage) {
    return {
      chosen: overrideImage,
      candidates: [{ image: overrideImage, score: Infinity, reasons: ["Override manuel"] }],
      overridden: true,
    };
  }

  const filtered = filterCandidates(pool, ctx);
  const scored: ScoredCandidate[] = filtered
    .map((image) => {
      const { score, reasons } = scoreImage(image, ctx);
      return { image, score, reasons };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.image.created_at.localeCompare(a.image.created_at);
    });

  return {
    chosen: scored[0]?.image ?? null,
    candidates: scored,
    overridden: false,
  };
}

export function buildEventKey(ctx: MatchContext): string {
  const a = ctx.home_team.trim() || "home";
  const b = ctx.away_team.trim() || "away";
  return `${ctx.sport}:${a}-vs-${b}`;
}
