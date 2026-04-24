import { NextRequest, NextResponse } from "next/server";
import { listTags, upsertTag } from "@/lib/repo/tags";
import type { TagKind } from "@/lib/types";
import { TAG_KINDS } from "@/lib/types";

export const dynamic = "force-dynamic";

function isValidKind(k: unknown): k is TagKind {
  return typeof k === "string" && (TAG_KINDS as readonly string[]).includes(k);
}

export async function GET() {
  return NextResponse.json({ tags: listTags() });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (!isValidKind(body.kind) || typeof body.value !== "string" || !body.value.trim()) {
    return NextResponse.json({ error: "Invalid kind/value" }, { status: 400 });
  }
  const tag = upsertTag(body.kind, body.value.trim());
  return NextResponse.json({ tag }, { status: 201 });
}
