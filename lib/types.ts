export type TagKind =
  | "team"
  | "player"
  | "country"
  | "competition"
  | "sport"
  | "mood"
  | "generic";

export const TAG_KINDS: TagKind[] = [
  "team",
  "player",
  "country",
  "competition",
  "sport",
  "mood",
  "generic",
];

export interface Tag {
  id: string;
  kind: TagKind;
  value: string;
}

export interface ImageTagLink {
  tag: Tag;
  weight: number;
}

export interface ImageRecord {
  id: string;
  storage_path: string;
  alt_text: string | null;
  created_at: string;
  tags: ImageTagLink[];
}

export interface Player {
  name: string;
  odd: number;
  isStarter: boolean;
}

export interface MatchContext {
  sport: string;
  competition: string;
  home_team: string;
  away_team: string;
  home_country: string;
  away_country: string;
  home_odd: number;
  away_odd: number;
  home_players: Player[];
  away_players: Player[];
  user_country: string;
  current_leader: "home" | "away" | null;
  event_key: string;
}

export interface ScoredCandidate {
  image: ImageRecord;
  score: number;
  reasons: string[];
}

export interface ResolutionResult {
  chosen: ImageRecord | null;
  candidates: ScoredCandidate[];
  overridden: boolean;
}

// Persistance (ce qu'on sérialise dans state.json)
export interface StoredImage {
  id: string;
  storage_path: string;
  alt_text: string | null;
  created_at: string;
}

export interface StoredImageTag {
  image_id: string;
  tag_id: string;
  weight: number;
}

export interface StoredOverride {
  event_key: string;
  image_id: string;
  created_at: string;
}

export interface AppState {
  images: StoredImage[];
  tags: Tag[];
  image_tags: StoredImageTag[];
  overrides: StoredOverride[];
}

export const EMPTY_STATE: AppState = {
  images: [],
  tags: [],
  image_tags: [],
  overrides: [],
};
