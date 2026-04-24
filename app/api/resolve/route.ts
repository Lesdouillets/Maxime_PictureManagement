import { NextRequest, NextResponse } from "next/server";
import { listImages, getImage } from "@/lib/repo/images";
import { getOverrideImageId } from "@/lib/repo/overrides";
import { resolve } from "@/lib/resolver";
import type { MatchContext } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ctx = (await req.json()) as MatchContext;
  const pool = listImages();

  let override = null;
  if (ctx.event_key) {
    const id = getOverrideImageId(ctx.event_key);
    if (id) override = getImage(id);
  }

  const result = resolve(ctx, pool, override);
  return NextResponse.json(result);
}
