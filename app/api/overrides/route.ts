import { NextRequest, NextResponse } from "next/server";
import { listOverrides, removeOverride, setOverride } from "@/lib/repo/overrides";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ overrides: listOverrides() });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (typeof body.event_key !== "string" || typeof body.image_id !== "string") {
    return NextResponse.json({ error: "Need event_key and image_id" }, { status: 400 });
  }
  setOverride(body.event_key, body.image_id);
  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("event_key");
  if (!key) return NextResponse.json({ error: "Need event_key" }, { status: 400 });
  removeOverride(key);
  return NextResponse.json({ ok: true });
}
