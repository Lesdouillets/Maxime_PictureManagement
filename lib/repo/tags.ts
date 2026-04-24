import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import type { Tag, TagKind } from "@/lib/types";

export function listTags(): (Tag & { usage_count: number })[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT t.id, t.kind, t.value, COUNT(it.image_id) AS usage_count
       FROM tags t
       LEFT JOIN image_tags it ON it.tag_id = t.id
       GROUP BY t.id
       ORDER BY t.kind, t.value`
    )
    .all() as (Tag & { usage_count: number })[];
  return rows;
}

export function findTag(kind: TagKind, value: string): Tag | null {
  const db = getDb();
  const row = db
    .prepare(`SELECT id, kind, value FROM tags WHERE kind = ? AND value = ?`)
    .get(kind, value) as Tag | undefined;
  return row ?? null;
}

export function upsertTag(kind: TagKind, value: string): Tag {
  const existing = findTag(kind, value);
  if (existing) return existing;
  const db = getDb();
  const id = crypto.randomUUID();
  db.prepare(`INSERT INTO tags (id, kind, value) VALUES (?, ?, ?)`).run(id, kind, value);
  return { id, kind, value };
}

export function updateTag(id: string, patch: { kind?: TagKind; value?: string }): Tag | null {
  const db = getDb();
  const fields: string[] = [];
  const values: unknown[] = [];
  if (patch.kind) {
    fields.push("kind = ?");
    values.push(patch.kind);
  }
  if (patch.value !== undefined) {
    fields.push("value = ?");
    values.push(patch.value);
  }
  if (fields.length === 0) {
    return (db.prepare(`SELECT id, kind, value FROM tags WHERE id = ?`).get(id) as Tag) ?? null;
  }
  values.push(id);
  db.prepare(`UPDATE tags SET ${fields.join(", ")} WHERE id = ?`).run(...values);
  return (db.prepare(`SELECT id, kind, value FROM tags WHERE id = ?`).get(id) as Tag) ?? null;
}

export function deleteTag(id: string): void {
  getDb().prepare(`DELETE FROM tags WHERE id = ?`).run(id);
}
