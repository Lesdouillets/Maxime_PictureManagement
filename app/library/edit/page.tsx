"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ImageEditor } from "@/components/ImageEditor";

function EditContent() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  return <ImageEditor imageId={id} />;
}

export default function EditPage() {
  return (
    <Suspense fallback={<div className="panel text-slate-400 text-sm">Chargement…</div>}>
      <EditContent />
    </Suspense>
  );
}
