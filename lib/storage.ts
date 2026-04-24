import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

export async function saveBuffer(buffer: Buffer, mime: string): Promise<string> {
  const ext = MIME_TO_EXT[mime.toLowerCase()] ?? "bin";
  const id = crypto.randomUUID();
  const filename = `${id}.${ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

export async function saveFromUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const mime = res.headers.get("content-type")?.split(";")[0].trim() ?? "image/jpeg";
  const buf = Buffer.from(await res.arrayBuffer());
  return saveBuffer(buf, mime);
}

export async function deleteStoragePath(storagePath: string): Promise<void> {
  if (!storagePath.startsWith("/uploads/")) return;
  const filename = storagePath.slice("/uploads/".length);
  const full = path.join(UPLOAD_DIR, filename);
  try {
    await fs.unlink(full);
  } catch {
    // ignore
  }
}
