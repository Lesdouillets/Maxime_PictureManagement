import { NextRequest, NextResponse } from "next/server";
import { attachTag, detachTag, getImage, setTagWeight } from "@/lib/repo/images";
import { upsertTag } from "@/lib/repo/tags";
import type { TagKind } from "@/lib/types";
import { TAG_KINDS } from "@/lib/types";

export const dynamic = "force-dynamic";

function isValidKind(k: unknown): k is TagKind {
  return typeof k === "string" && (TAG_KINDS as readonly string[]).includes(k);
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => ({}));
  if (!getImage(params.id)) return NextResponse.json({ error: "Image not found" }, { status: 404 });

  let tagId: string | null = body.tag_id ?? null;
  if (!tagId) {
    if (!isValidKind(body.kind) || typeof body.value !== "string" || !body.value.trim()) {
      return NextResponse.json({ error: "Invalid tag kind/value" }, { status: 400 });
    }
    const tag = upsertTag(body.kind, body.value.trim());
    tagId = tag.id;
  }

  const weight = typeof body.weight === "number" ? body.weight : 1;
  attachTag(params.id, tagId, weight);
  return NextResponse.json({ image: getImage(params.id) });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => ({}));
  if (!body.tag_id || typeof body.weight !== "number") {
    return NextResponse.json({ error: "Need tag_id and weight" }, { status: 400 });
  }
  setTagWeight(params.id, body.tag_id, body.weight);
  return NextResponse.json({ image: getImage(params.id) });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { searchParams } = new URL(req.url);
  const tagId = searchParams.get("tag_id");
  if (!tagId) return NextResponse.json({ error: "Need tag_id query param" }, { status: 400 });
  detachTag(params.id, tagId);
  return NextResponse.json({ image: getImage(params.id) });
}
