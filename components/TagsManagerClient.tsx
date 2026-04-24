"use client";

import { useEffect, useMemo, useState } from "react";
import { TAG_KINDS, type TagKind } from "@/lib/types";

type TagRow = { id: string; kind: TagKind; value: string; usage_count: number };

export function TagsManagerClient() {
  const [tags, setTags] = useState<TagRow[]>([]);
  const [filterKind, setFilterKind] = useState<TagKind | "all">("all");
  const [newKind, setNewKind] = useState<TagKind>("team");
  const [newValue, setNewValue] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ kind: TagKind; value: string }>({
    kind: "team",
    value: "",
  });
  const [err, setErr] = useState<string | null>(null);

  async function reload() {
    const res = await fetch("/api/tags", { cache: "no-store" });
    const data = await res.json();
    setTags(data.tags);
  }

  useEffect(() => {
    reload();
  }, []);

  const filtered = useMemo(() => {
    return filterKind === "all" ? tags : tags.filter((t) => t.kind === filterKind);
  }, [tags, filterKind]);

  async function create() {
    setErr(null);
    const v = newValue.trim();
    if (!v) return;
    const res = await fetch("/api/tags", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: newKind, value: v }),
    });
    if (!res.ok) {
      setErr((await res.json()).error ?? "Création échouée");
      return;
    }
    setNewValue("");
    await reload();
  }

  function startEdit(row: TagRow) {
    setEditingId(row.id);
    setDraft({ kind: row.kind, value: row.value });
  }

  async function saveEdit(id: string) {
    setErr(null);
    const res = await fetch(`/api/tags/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(draft),
    });
    if (!res.ok) {
      setErr((await res.json()).error ?? "Mise à jour échouée");
      return;
    }
    setEditingId(null);
    await reload();
  }

  async function remove(row: TagRow) {
    const warn =
      row.usage_count > 0
        ? `Ce tag est attaché à ${row.usage_count} image(s). Supprimer quand même ?`
        : "Supprimer ce tag ?";
    if (!confirm(warn)) return;
    await fetch(`/api/tags/${row.id}`, { method: "DELETE" });
    await reload();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Référentiel des tags</h1>

      <div className="panel flex flex-wrap gap-3 items-end">
        <div>
          <label className="label">Kind</label>
          <select
            className="input"
            value={newKind}
            onChange={(e) => setNewKind(e.target.value as TagKind)}
          >
            {TAG_KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[12rem]">
          <label className="label">Valeur</label>
          <input
            className="input"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="ex. France"
          />
        </div>
        <button className="btn-primary" onClick={create}>
          Créer
        </button>
        {err && <p className="text-red-400 text-sm w-full">{err}</p>}
      </div>

      <div className="panel">
        <div className="flex items-center gap-2 mb-3">
          <label className="label mb-0">Filtrer</label>
          <select
            className="input w-40"
            value={filterKind}
            onChange={(e) => setFilterKind(e.target.value as TagKind | "all")}
          >
            <option value="all">— Tous —</option>
            {TAG_KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-400 ml-auto">{filtered.length} tags</span>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-400 border-b border-slate-800">
              <th className="py-2 pr-2">Kind</th>
              <th className="py-2 pr-2">Valeur</th>
              <th className="py-2 pr-2">Images</th>
              <th className="py-2 pr-2 w-64">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id} className="border-b border-slate-900">
                <td className="py-2 pr-2">
                  {editingId === row.id ? (
                    <select
                      className="input"
                      value={draft.kind}
                      onChange={(e) => setDraft({ ...draft, kind: e.target.value as TagKind })}
                    >
                      {TAG_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className={`chip chip-${row.kind}`}>{row.kind}</span>
                  )}
                </td>
                <td className="py-2 pr-2">
                  {editingId === row.id ? (
                    <input
                      className="input"
                      value={draft.value}
                      onChange={(e) => setDraft({ ...draft, value: e.target.value })}
                    />
                  ) : (
                    row.value
                  )}
                </td>
                <td className="py-2 pr-2">{row.usage_count}</td>
                <td className="py-2 pr-2">
                  {editingId === row.id ? (
                    <div className="flex gap-2">
                      <button className="btn-primary" onClick={() => saveEdit(row.id)}>
                        Enregistrer
                      </button>
                      <button className="btn-secondary" onClick={() => setEditingId(null)}>
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <button className="btn-secondary" onClick={() => startEdit(row)}>
                        Éditer
                      </button>
                      <button className="btn-danger" onClick={() => remove(row)}>
                        Supprimer
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center text-slate-500 py-6">
                  Aucun tag.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
