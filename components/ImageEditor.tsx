"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TagChip } from "@/components/TagChip";
import { TagPicker } from "@/components/TagPicker";
import type { ImageRecord, Tag, TagKind } from "@/lib/types";

interface Props {
  initial: ImageRecord;
}

export function ImageEditor({ initial }: Props) {
  const router = useRouter();
  const [image, setImage] = useState<ImageRecord>(initial);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [alt, setAlt] = useState(initial.alt_text ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/tags", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAllTags(d.tags));
  }, []);

  async function saveAlt() {
    if (alt === (image.alt_text ?? "")) return;
    setSaving(true);
    const res = await fetch(`/api/images/${image.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ alt_text: alt }),
    });
    const data = await res.json();
    setImage(data.image);
    setSaving(false);
  }

  async function addTag(payload: { kind: TagKind; value: string; weight: number }) {
    const res = await fetch(`/api/images/${image.id}/tags`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setImage(data.image);
    const tg = await fetch("/api/tags", { cache: "no-store" }).then((r) => r.json());
    setAllTags(tg.tags);
  }

  async function removeTag(tagId: string) {
    const res = await fetch(`/api/images/${image.id}/tags?tag_id=${tagId}`, {
      method: "DELETE",
    });
    const data = await res.json();
    setImage(data.image);
  }

  async function setWeight(tagId: string, weight: number) {
    const res = await fetch(`/api/images/${image.id}/tags`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tag_id: tagId, weight }),
    });
    const data = await res.json();
    setImage(data.image);
  }

  async function deleteImage() {
    if (!confirm("Supprimer cette image ? Cette action est définitive.")) return;
    await fetch(`/api/images/${image.id}`, { method: "DELETE" });
    router.push("/library");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <button className="btn-secondary" onClick={() => router.push("/library")}>
          ← Retour
        </button>
        <h1 className="text-xl font-semibold flex-1">Édition d&apos;image</h1>
        <button className="btn-danger" onClick={deleteImage}>
          Supprimer
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="panel">
          <div className="aspect-video bg-slate-950 rounded-md overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.storage_path}
              alt={image.alt_text ?? ""}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="mt-3 text-xs text-slate-400">
            <div>ID : <span className="font-mono">{image.id}</span></div>
            <div>Ajoutée : {image.created_at}</div>
            <div>Fichier : {image.storage_path}</div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="panel">
            <label className="label">Alt text</label>
            <input
              className="input"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              onBlur={saveAlt}
            />
            <div className="text-xs text-slate-500 mt-1">
              {saving ? "Enregistrement..." : "Sauvegarde au blur"}
            </div>
          </div>

          <div className="panel space-y-3">
            <h2 className="font-semibold">Tags attachés</h2>
            {image.tags.length === 0 ? (
              <p className="text-sm text-slate-400">Aucun tag.</p>
            ) : (
              <ul className="space-y-2">
                {image.tags.map(({ tag, weight }) => (
                  <li key={tag.id} className="flex items-center gap-2">
                    <TagChip tag={tag} />
                    <label className="text-xs text-slate-400 ml-auto">Weight</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      className="input w-16"
                      value={weight}
                      onChange={(e) =>
                        setWeight(tag.id, Math.max(1, Math.min(5, Number(e.target.value) || 1)))
                      }
                    />
                    <button
                      className="btn-danger text-xs py-1 px-2"
                      onClick={() => removeTag(tag.id)}
                    >
                      Retirer
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="panel space-y-3">
            <h2 className="font-semibold">Ajouter un tag</h2>
            <TagPicker allTags={allTags} onPick={addTag} />
            <p className="text-xs text-slate-500">
              Si la valeur n&apos;existe pas, le tag sera créé automatiquement.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
