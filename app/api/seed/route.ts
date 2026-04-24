import { NextResponse } from "next/server";
import { listImages, createImage, attachTag } from "@/lib/repo/images";
import { upsertTag } from "@/lib/repo/tags";
import { saveFromUrl } from "@/lib/storage";
import type { TagKind } from "@/lib/types";

export const dynamic = "force-dynamic";

interface SeedItem {
  alt: string;
  url: string;
  tags: { kind: TagKind; value: string; weight?: number }[];
}

const SEED: SeedItem[] = [
  {
    alt: "Drapeau France",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Flag_of_France.svg/800px-Flag_of_France.svg.png",
    tags: [
      { kind: "country", value: "FR", weight: 3 },
      { kind: "team", value: "France" },
      { kind: "sport", value: "football" },
      { kind: "generic", value: "flag" },
    ],
  },
  {
    alt: "Drapeau Portugal",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Flag_of_Portugal.svg/800px-Flag_of_Portugal.svg.png",
    tags: [
      { kind: "country", value: "PT", weight: 3 },
      { kind: "team", value: "Portugal" },
      { kind: "sport", value: "football" },
      { kind: "generic", value: "flag" },
    ],
  },
  {
    alt: "Photo Mbappé (placeholder)",
    url: "https://picsum.photos/seed/mbappe/800/450",
    tags: [
      { kind: "player", value: "Mbappé", weight: 3 },
      { kind: "team", value: "France", weight: 2 },
      { kind: "country", value: "FR" },
      { kind: "sport", value: "football" },
    ],
  },
  {
    alt: "Photo Griezmann (placeholder)",
    url: "https://picsum.photos/seed/griezmann/800/450",
    tags: [
      { kind: "player", value: "Griezmann", weight: 3 },
      { kind: "team", value: "France", weight: 2 },
      { kind: "country", value: "FR" },
      { kind: "sport", value: "football" },
    ],
  },
  {
    alt: "Photo Ronaldo (placeholder)",
    url: "https://picsum.photos/seed/ronaldo/800/450",
    tags: [
      { kind: "player", value: "Ronaldo", weight: 3 },
      { kind: "team", value: "Portugal", weight: 2 },
      { kind: "country", value: "PT" },
      { kind: "sport", value: "football" },
    ],
  },
  {
    alt: "Photo Bernardo Fernandes (placeholder)",
    url: "https://picsum.photos/seed/bfernandes/800/450",
    tags: [
      { kind: "player", value: "B. Fernandes", weight: 3 },
      { kind: "team", value: "Portugal", weight: 2 },
      { kind: "country", value: "PT" },
      { kind: "sport", value: "football" },
    ],
  },
  {
    alt: "Visuel générique Euro 2028",
    url: "https://picsum.photos/seed/euro2028/800/450",
    tags: [
      { kind: "competition", value: "Euro 2028", weight: 3 },
      { kind: "sport", value: "football" },
      { kind: "generic", value: "competition" },
    ],
  },
  {
    alt: "Visuel générique football",
    url: "https://picsum.photos/seed/football-generic/800/450",
    tags: [
      { kind: "sport", value: "football" },
      { kind: "generic", value: "football" },
    ],
  },
];

export async function POST() {
  const existing = listImages();
  const existingAlts = new Set(existing.map((i) => i.alt_text ?? ""));
  const created: string[] = [];
  const skipped: string[] = [];

  for (const item of SEED) {
    if (existingAlts.has(item.alt)) {
      skipped.push(item.alt);
      continue;
    }
    try {
      const path = await saveFromUrl(item.url);
      const image = createImage(path, item.alt);
      for (const t of item.tags) {
        const tag = upsertTag(t.kind, t.value);
        attachTag(image.id, tag.id, t.weight ?? 1);
      }
      created.push(item.alt);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      skipped.push(`${item.alt} (erreur: ${message})`);
    }
  }

  return NextResponse.json({ created, skipped });
}
