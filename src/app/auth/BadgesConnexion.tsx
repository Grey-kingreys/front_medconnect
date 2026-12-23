"use client";

import { useSyncExternalStore } from "react";
import { pontDesktop } from "@/lib/caisse/contrat_desktop";

const sAbonnerAucun = () => () => {};

/**
 * Atouts affichés sur les pages de connexion. « Hors-ligne » n'apparaît que dans la caisse
 * desktop (pont présent) : le web et le mobile ne fonctionnent pas sans réseau.
 */
export default function BadgesConnexion() {
  const surDesktop = useSyncExternalStore(sAbonnerAucun, () => pontDesktop() !== null, () => false);
  const badges = surDesktop ? ["Sécurisé", "Hors-ligne", "Gratuit"] : ["Sécurisé", "Gratuit"];
  return (
    <div className="flex flex-wrap gap-3">
      {badges.map((tag) => (
        <span
          key={tag}
          className="px-3 py-1.5 text-xs font-medium text-texte-action bg-action-soft border border-bordure rounded-full"
        >
          ✓ {tag}
        </span>
      ))}
    </div>
  );
}
