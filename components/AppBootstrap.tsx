"use client";

import { useEffect, useState } from "react";
import { hasToken } from "@/lib/gitSync";
import { initialLoad } from "@/lib/clientRepo";
import { TokenGate } from "@/components/TokenGate";

export function AppBootstrap({ children }: { children: React.ReactNode }) {
  const [bootstrapped, setBootstrapped] = useState(false);
  const [tokenMissing, setTokenMissing] = useState(false);

  useEffect(() => {
    setTokenMissing(!hasToken());
    initialLoad().finally(() => setBootstrapped(true));
  }, []);

  return (
    <>
      {tokenMissing && (
        <TokenGate
          onSaved={async () => {
            setTokenMissing(false);
            await initialLoad();
          }}
        />
      )}
      {bootstrapped ? (
        children
      ) : (
        <div className="panel text-sm text-slate-400">Chargement de l&apos;état...</div>
      )}
    </>
  );
}
