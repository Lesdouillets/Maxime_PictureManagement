import { NextRequest, NextResponse } from "next/server";
import { deleteTag, updateTag } from "@/lib/repo/tags";
import type { TagKind } from "@/lib/types";
import { TAG_KINDS } from "@/lib/types";

export const dynamic = "force-dynamic";

function isValidKind(k: unknown): k is TagKind {
  return typeof k === "string" && (TAG_KINDS as readonly string[]).includes(k);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => ({}));
  const patch: { kind?: TagKind; value?: string } = {};
  if (body.kind !== undefined) {
    if (!isValidKind(body.kind)) {
      return NextResponse.json({ error: "Invalid kind" }, { status: 400 });
    }
    patch.kind = body.kind;
  }
  if (typeof body.value === "string") patch.value = body.value.trim();
  try {
    const tag = updateTag(params.id, patch);
    if (!tag) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ tag });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Update failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  deleteTag(params.id);
  return NextResponse.json({ ok: true });
}
