import { notFound } from "next/navigation";
import { getImage } from "@/lib/repo/images";
import { ImageEditor } from "@/components/ImageEditor";

export const dynamic = "force-dynamic";

export default function ImagePage({ params }: { params: { id: string } }) {
  const image = getImage(params.id);
  if (!image) notFound();
  return <ImageEditor initial={image} />;
}
