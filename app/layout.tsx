import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import { AppBootstrap } from "@/components/AppBootstrap";
import { SyncStatus } from "@/components/SyncStatus";

export const metadata: Metadata = {
  title: "Picture Management — Prototype",
  description: "Dynamic picture resolution for match cards",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <div className="min-h-screen flex flex-col">
          <header className="border-b border-slate-800 bg-slate-950/70 backdrop-blur sticky top-0 z-10">
            <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-6">
              <Link href="/" className="font-semibold text-cyan-300">
                Picture Management
              </Link>
              <nav className="flex gap-4 text-sm text-slate-300">
                <Link href="/" className="hover:text-white">Dashboard</Link>
                <Link href="/library" className="hover:text-white">Bibliothèque</Link>
                <Link href="/tags" className="hover:text-white">Tags</Link>
                <Link href="/overrides" className="hover:text-white">Overrides</Link>
              </nav>
              <div className="ml-auto">
                <SyncStatus />
              </div>
            </div>
          </header>
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
            <AppBootstrap>{children}</AppBootstrap>
          </main>
        </div>
      </body>
    </html>
  );
}
