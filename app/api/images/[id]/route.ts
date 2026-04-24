import { NextRequest, NextResponse } from "next/server";
import { deleteImage, getImage, updateImage } from "@/lib/repo/images";
import { deleteStoragePath } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const image = getImage(params.id);
  if (!image) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ image });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => ({}));
  const image = updateImage(params.id, { alt_text: body.alt_text });
  if (!image) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ image });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const removed = deleteImage(params.id);
  if (!removed) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await deleteStoragePath(removed.storage_path);
  return NextResponse.json({ ok: true });
}
