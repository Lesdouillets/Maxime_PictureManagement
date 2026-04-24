"use client";

import { useRef, useState } from "react";

interface Props {
  onUploaded: () => void | Promise<void>;
}

export function ImageUploader({ onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    setErr(null);
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);
        form.append("alt_text", file.name.replace(/\.[^.]+$/, ""));
        const res = await fetch("/api/images", { method: "POST", body: form });
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      }
      await onUploaded();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <div
        className={`border-2 border-dashed rounded-md p-6 text-center transition ${
          dragging ? "border-cyan-400 bg-cyan-500/5" : "border-slate-700"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <p className="text-sm text-slate-300 mb-2">
          Glisse-dépose des images ici, ou
        </p>
        <button
          type="button"
          className="btn-primary"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Upload en cours..." : "Choisir des fichiers"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {err && <p className="text-red-400 text-sm mt-2">{err}</p>}
      </div>
    </div>
  );
}
