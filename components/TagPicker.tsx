"use client";

import { useEffect, useMemo, useState } from "react";
import { TAG_KINDS, type Tag, type TagKind } from "@/lib/types";

interface Props {
  allTags: Tag[];
  onPick: (payload: { kind: TagKind; value: string; weight: number }) => Promise<void> | void;
}

export function TagPicker({ allTags, onPick }: Props) {
  const [kind, setKind] = useState<TagKind>("team");
  const [value, setValue] = useState("");
  const [weight, setWeight] = useState(1);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  const suggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    return allTags
      .filter((t) => t.kind === kind)
      .filter((t) => (q ? t.value.toLowerCase().includes(q) : true))
      .slice(0, 8);
  }, [allTags, kind, value]);

  useEffect(() => setSuggestionsOpen(false), [kind]);

  async function submit(v: string) {
    const val = v.trim();
    if (!val) return;
    await onPick({ kind, value: val, weight });
    setValue("");
    setSuggestionsOpen(false);
  }

  return (
    <div className="flex flex-wrap gap-2 items-end">
      <div className="min-w-[8rem]">
        <label className="label">Kind</label>
        <select
          className="input"
          value={kind}
          onChange={(e) => setKind(e.target.value as TagKind)}
        >
          {TAG_KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>
      <div className="relative flex-1 min-w-[12rem]">
        <label className="label">Valeur</label>
        <input
          className="input"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setSuggestionsOpen(true);
          }}
          onFocus={() => setSuggestionsOpen(true)}
          onBlur={() => setTimeout(() => setSuggestionsOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit(value);
            }
          }}
          placeholder="Tape ou choisis..."
        />
        {suggestionsOpen && suggestions.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full bg-slate-900 border border-slate-700 rounded-md shadow-lg max-h-48 overflow-auto">
            {suggestions.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="w-full text-left px-2 py-1.5 text-sm hover:bg-slate-800"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => submit(s.value)}
                >
                  {s.value}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="w-20">
        <label className="label">Weight</label>
        <input
          type="number"
          min={1}
          max={5}
          className="input"
          value={weight}
          onChange={(e) => setWeight(Math.max(1, Math.min(5, Number(e.target.value) || 1)))}
        />
      </div>
      <button type="button" className="btn-primary" onClick={() => submit(value)}>
        Ajouter
      </button>
    </div>
  );
}
