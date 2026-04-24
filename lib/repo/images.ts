import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import type { ImageRecord, Tag, TagKind } from "@/lib/types";

interface ImageRow {
  id: string;
  storage_path: string;
  alt_text: string | null;
  created_at: string;
}

interface TagJoinRow {
  image_id: string;
  tag_id: string;
  weight: number;
  kind: TagKind;
  value: string;
}

function hydrateTags(images: ImageRow[]): ImageRecord[] {
  if (images.length === 0) return [];
  const ids = images.map((i) => i.id);
  const db = getDb();
  const placeholders = ids.map(() => "?").join(",");
  const joinRows = db
    .prepare(
      `SELECT it.image_id, it.tag_id, it.weight, t.kind, t.value
       FROM image_tags it
       JOIN tags t ON t.id = it.tag_id
       WHERE it.image_id IN (${placeholders})`
    )
    .all(...ids) as TagJoinRow[];

  const byImage = new Map<string, ImageRecord["tags"]>();
  for (const img of images) byImage.set(img.id, []);
  for (const r of joinRows) {
    byImage.get(r.image_id)!.push({
      tag: { id: r.tag_id, kind: r.kind, value: r.value },
      weight: r.weight,
    });
  }

  return images.map((img) => ({
    ...img,
    tags: byImage.get(img.id) ?? [],
  }));
}

export function listImages(): ImageRecord[] {
  const rows = getDb()
    .prepare(`SELECT id, storage_path, alt_text, created_at FROM images ORDER BY created_at DESC`)
    .all() as ImageRow[];
  return hydrateTags(rows);
}

export function getImage(id: string): ImageRecord | null {
  const row = getDb()
    .prepare(`SELECT id, storage_path, alt_text, created_at FROM images WHERE id = ?`)
    .get(id) as ImageRow | undefined;
  if (!row) return null;
  return hydrateTags([row])[0];
}

export function createImage(storagePath: string, altText?: string | null): ImageRecord {
  const db = getDb();
  const id = crypto.randomUUID();
  db.prepare(`INSERT INTO images (id, storage_path, alt_text) VALUES (?, ?, ?)`).run(
    id,
    storagePath,
    altText ?? null
  );
  return getImage(id)!;
}

export function updateImage(id: string, patch: { alt_text?: string | null }): ImageRecord | null {
  const db = getDb();
  if (patch.alt_text !== undefined) {
    db.prepare(`UPDATE images SET alt_text = ? WHERE id = ?`).run(patch.alt_text, id);
  }
  return getImage(id);
}

export function deleteImage(id: string): { storage_path: string } | null {
  const db = getDb();
  const row = db
    .prepare(`SELECT storage_path FROM images WHERE id = ?`)
    .get(id) as { storage_path: string } | undefined;
  if (!row) return null;
  db.prepare(`DELETE FROM images WHERE id = ?`).run(id);
  return row;
}

export function attachTag(imageId: string, tagId: string, weight: number = 1): void {
  getDb()
    .prepare(
      `INSERT INTO image_tags (image_id, tag_id, weight) VALUES (?, ?, ?)
       ON CONFLICT(image_id, tag_id) DO UPDATE SET weight = excluded.weight`
    )
    .run(imageId, tagId, weight);
}

export function detachTag(imageId: string, tagId: string): void {
  getDb().prepare(`DELETE FROM image_tags WHERE image_id = ? AND tag_id = ?`).run(imageId, tagId);
}

export function setTagWeight(imageId: string, tagId: string, weight: number): void {
  getDb()
    .prepare(`UPDATE image_tags SET weight = ? WHERE image_id = ? AND tag_id = ?`)
    .run(weight, imageId, tagId);
}
