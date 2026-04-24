"use client";

import { useState } from "react";
import { setToken } from "@/lib/gitSync";

interface Props {
  onSaved: () => void;
}

export function TokenGate({ onSaved }: Props) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    const trimmed = value.trim();
    if (!trimmed) {
      setError("Colle ton Personal Access Token GitHub.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${trimmed}`,
          Accept: "application/vnd.github+json",
        },
      });
      if (!res.ok) {
        setError("Token invalide ou sans les droits. Vérifie les scopes (repo).");
        setBusy(false);
        return;
      }
      setToken(trimmed);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur réseau");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="panel max-w-md w-full space-y-3">
        <h2 className="font-semibold text-lg">Connecter ton compte GitHub</h2>
        <p className="text-sm text-slate-400">
          Pour synchroniser tes modifs dans le repo, colle un{" "}
          <a
            className="text-cyan-400 underline"
            href="https://github.com/settings/personal-access-tokens/new"
            target="_blank"
            rel="noreferrer"
          >
            Personal Access Token
          </a>{" "}
          avec accès en écriture au repo de ce prototype. Le token est stocké
          uniquement dans ton navigateur (localStorage) et n&apos;est jamais
          envoyé ailleurs que vers api.github.com.
        </p>
        <label className="label">Token</label>
        <input
          className="input"
          type="password"
          placeholder="github_pat_..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <div className="flex justify-end gap-2">
          <button className="btn-primary" onClick={submit} disabled={busy}>
            {busy ? "Vérification..." : "Connecter"}
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Tu pourras te déconnecter plus tard via le bouton en haut à droite.
        </p>
      </div>
    </div>
  );
}
