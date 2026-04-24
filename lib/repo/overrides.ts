import { getDb } from "@/lib/db";
import { getImage } from "@/lib/repo/images";
import type { ImageRecord } from "@/lib/types";

export interface OverrideRow {
  event_key: string;
  image: ImageRecord;
  created_at: string;
}

export function listOverrides(): OverrideRow[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT event_key, image_id, created_at FROM event_overrides ORDER BY created_at DESC`)
    .all() as { event_key: string; image_id: string; created_at: string }[];
  const out: OverrideRow[] = [];
  for (const r of rows) {
    const img = getImage(r.image_id);
    if (img) out.push({ event_key: r.event_key, image: img, created_at: r.created_at });
  }
  return out;
}

export function getOverrideImageId(eventKey: string): string | null {
  const db = getDb();
  const row = db
    .prepare(`SELECT image_id FROM event_overrides WHERE event_key = ?`)
    .get(eventKey) as { image_id: string } | undefined;
  return row?.image_id ?? null;
}

export function setOverride(eventKey: string, imageId: string): void {
  getDb()
    .prepare(
      `INSERT INTO event_overrides (event_key, image_id) VALUES (?, ?)
       ON CONFLICT(event_key) DO UPDATE SET image_id = excluded.image_id, created_at = datetime('now')`
    )
    .run(eventKey, imageId);
}

export function removeOverride(eventKey: string): void {
  getDb().prepare(`DELETE FROM event_overrides WHERE event_key = ?`).run(eventKey);
}
