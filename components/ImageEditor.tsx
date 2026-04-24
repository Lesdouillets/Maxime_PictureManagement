"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { TagChip } from "@/components/TagChip";
import { TagPicker } from "@/components/TagPicker";
import { assetUrl } from "@/lib/config";
import {
  attachTagToImage,
  deleteImage,
  detachTagFromImage,
  setTagWeight,
  updateImage,
} from "@/lib/clientRepo";
import { toImageRecord, useStore } from "@/lib/store";
import type { TagKind } from "@/lib/types";

interface Props {
  imageId: string;
}

export function ImageEditor({ imageId }: Props) {
  const router = useRouter();
  const { state } = useStore();
  const image = useMemo(() => toImageRecord(state, imageId), [state, imageId]);
  const [saving, setSaving] = useState(false);
  const [alt, setAlt] = useState<string>(image?.alt_text ?? "");

  if (!image) {
    return (
      <div className="panel">
        <p className="text-sm text-slate-400">Image introuvable.</p>
        <button className="btn-secondary mt-2" onClick={() => router.push("/library")}>
          ← Retour
        </button>
      </div>
    );
  }

  async function saveAlt() {
    if (!image) return;
    if (alt === (image.alt_text ?? "")) return;
    setSaving(true);
    try {
      await updateImage(image.id, { alt_text: alt });
    } finally {
      setSaving(false);
    }
  }

  async function addTag(payload: { kind: TagKind; value: string; weight: number }) {
    await attachTagToImage(image!.id, payload);
  }

  async function removeTag(tagId: string) {
    await detachTagFromImage(image!.id, tagId);
  }

  async function setWeight(tagId: string, weight: number) {
    await setTagWeight(image!.id, tagId, weight);
  }

  async function doDelete() {
    if (!confirm("Supprimer cette image ? (le binaire et l'entrée state.json seront supprimés du repo)")) return;
    await deleteImage(image!.id);
    router.push("/library");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <button className="btn-secondary" onClick={() => router.push("/library")}>
          ← Retour
        </button>
        <h1 className="text-xl font-semibold flex-1">Édition d&apos;image</h1>
        <button className="btn-danger" onClick={doDelete}>
          Supprimer
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="panel">
          <div className="aspect-video bg-slate-950 rounded-md overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetUrl(image.storage_path)}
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
              {saving ? "Commit en cours..." : "Sauvegarde au blur (= commit)"}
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
            <TagPicker allTags={state.tags} onPick={addTag} />
            <p className="text-xs text-slate-500">
              Si la valeur n&apos;existe pas, le tag est créé automatiquement.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
