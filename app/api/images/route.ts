import { NextRequest, NextResponse } from "next/server";
import { createImage, listImages } from "@/lib/repo/images";
import { saveBuffer, saveFromUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ images: listImages() });
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file");
    const alt = (form.get("alt_text") as string | null) ?? null;
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }
    const buf = Buffer.from(await file.arrayBuffer());
    const path = await saveBuffer(buf, file.type || "image/jpeg");
    const image = createImage(path, alt);
    return NextResponse.json({ image }, { status: 201 });
  }

  const body = await req.json().catch(() => ({}));
  if (body.url) {
    const path = await saveFromUrl(body.url);
    const image = createImage(path, body.alt_text ?? null);
    return NextResponse.json({ image }, { status: 201 });
  }

  return NextResponse.json({ error: "Provide multipart file or {url}" }, { status: 400 });
}
