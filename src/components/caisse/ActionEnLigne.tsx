"use client";

import Link from "next/link";
import { WifiOff } from "lucide-react";

/** Remplace une page qui demande le réseau quand le poste est hors ligne (même mise en page que PageNonDisponible). */
export default function ActionEnLigne() {
  return (
    <section
      aria-labelledby="titre-action-en-ligne"
      className="max-w-xl mx-auto mt-8 bg-surface border border-bordure rounded-2xl p-6 sm:p-8 text-center"
    >
      <div className="mx-auto mb-4 w-12 h-12 rounded-xl bg-surface-alt flex items-center justify-center text-texte-discret">
        <WifiOff className="w-6 h-6" aria-hidden="true" />
      </div>
      <h1
        id="titre-action-en-ligne"
        className="text-lg font-semibold text-texte mb-2"
        style={{ fontFamily: "var(--font-outfit, var(--font-inter))" }}
      >
        Cette action demande une connexion.
      </h1>
      <p className="text-sm text-texte-discret mb-6">
        Inventaire, clôture, rapports, fiches et prix se font avec internet. Les ventes et la caisse continuent sur ce poste.
      </p>
      <Link
        href="/dashboard/vente"
        className="inline-flex px-4 py-2 rounded-xl text-sm font-medium bg-action-soft text-texte-action hover:bg-surface-alt transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-action"
      >
        Aller à la vente
      </Link>
    </section>
  );
}
