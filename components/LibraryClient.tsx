"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ImageUploader } from "@/components/ImageUploader";
import { TagChip } from "@/components/TagChip";
import { TAG_KINDS, type ImageRecord, type Tag, type TagKind } from "@/lib/types";

export function LibraryClient() {
  const [images, setImages] = useState<ImageRecord[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [filterKind, setFilterKind] = useState<TagKind | "all">("all");
  const [filterValue, setFilterValue] = useState<string>("");
  const [query, setQuery] = useState("");
  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState<string | null>(null);

  async function reload() {
    const [imgRes, tagRes] = await Promise.all([
      fetch("/api/images", { cache: "no-store" }),
      fetch("/api/tags", { cache: "no-store" }),
    ]);
    const imgs = (await imgRes.json()).images as ImageRecord[];
    const tgs = (await tagRes.json()).tags as Tag[];
    setImages(imgs);
    setTags(tgs);
  }

  useEffect(() => {
    reload();
  }, []);

  const filterValues = useMemo(() => {
    if (filterKind === "all") return [];
    return tags.filter((t) => t.kind === filterKind).map((t) => t.value);
  }, [tags, filterKind]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return images.filter((img) => {
      if (q && !(img.alt_text ?? "").toLowerCase().includes(q)) return false;
      if (filterKind !== "all") {
        const match = img.tags.some(
          (t) =>
            t.tag.kind === filterKind &&
            (filterValue ? t.tag.value === filterValue : true)
        );
        if (!match) return false;
      }
      return true;
    });
  }, [images, query, filterKind, filterValue]);

  async function runSeed() {
    setSeeding(true);
    setSeedMsg(null);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      setSeedMsg(
        `Créés: ${data.created.length}. Ignorés: ${data.skipped.length}.`
      );
      await reload();
    } catch (e) {
      setSeedMsg(e instanceof Error ? e.message : "Erreur seed");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <h1 className="text-xl font-semibold flex-1">Bibliothèque d&apos;images</h1>
        <button className="btn-secondary" onClick={runSeed} disabled={seeding}>
          {seeding ? "Chargement..." : "Charger le seed de démo"}
        </button>
      </div>
      {seedMsg && <p className="text-sm text-slate-400">{seedMsg}</p>}

      <ImageUploader onUploaded={reload} />

      <div className="panel flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[10rem]">
          <label className="label">Recherche (alt)</label>
          <input
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ex. mbappe"
          />
        </div>
        <div>
          <label className="label">Filtrer par kind</label>
          <select
            className="input"
            value={filterKind}
            onChange={(e) => {
              setFilterKind(e.target.value as TagKind | "all");
              setFilterValue("");
            }}
          >
            <option value="all">— Tous —</option>
            {TAG_KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>
        {filterKind !== "all" && (
          <div>
            <label className="label">Valeur</label>
            <select
              className="input"
              value={filterValue}
              onChange={(e) => setFilterValue(e.target.value)}
            >
              <option value="">— Toutes —</option>
              {filterValues.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="text-xs text-slate-400 ml-auto">
          {filtered.length} / {images.length} images
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.map((img) => (
          <Link
            key={img.id}
            href={`/library/${img.id}`}
            className="panel hover:border-cyan-500 transition block"
          >
            <div className="aspect-video bg-slate-950 rounded-md overflow-hidden mb-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.storage_path}
                alt={img.alt_text ?? ""}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="text-sm truncate">{img.alt_text ?? "(sans alt)"}</div>
            <div className="flex flex-wrap gap-1 mt-1">
              {img.tags.slice(0, 4).map(({ tag, weight }) => (
                <TagChip key={tag.id} tag={tag} weight={weight} />
              ))}
              {img.tags.length > 4 && (
                <span className="text-xs text-slate-500">+{img.tags.length - 4}</span>
              )}
            </div>
          </Link>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full text-center text-slate-400 py-8">
            Aucune image. Upload ou charge le seed.
          </div>
        )}
      </div>
    </div>
  );
}
