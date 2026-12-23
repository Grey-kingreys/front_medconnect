import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Lit les sources des pages pharmacie (lot C3a) : plus aucun dégradé, flou, translucide, ombre
// ni couleur en dur ou nommée. Seules les classes à jetons de la charte sont admises.
const racine = join(__dirname, "..");
const PERIMETRE = [
  "components/pharmacie",
  "components/caisse",
  "app/dashboard/vente",
  "app/dashboard/ventes",
  "app/dashboard/caisse",
  "app/dashboard/clotures",
  "app/dashboard/poste",
  "app/dashboard/anomalies",
  "app/dashboard/stock",
  "app/dashboard/receptions",
  "app/dashboard/inventaire",
  "app/dashboard/credits",
  "app/dashboard/appareils",
  "app/dashboard/medicaments",
  "app/dashboard/page.tsx",
  "components/dashboard",
  "app/dashboard/structure",
  "app/dashboard/membres",
  "theme/ui.ts",
  "app/dashboard/profil",
  "components/NotificationBell.tsx",
  "components/Toast.tsx",
  "components/ThemeSwitcher.tsx",
  "components/InstallAppButton.tsx",
  "components/PWAInstallButton.tsx",
  "components/PageNonDisponible.tsx",
  "components/FileUpload.tsx",
  "app/dashboard/chat",
  "app/dashboard/ordonnances",
  "app/dashboard/catalogue",
  "components/OrdonnanceMedicamentsInput.tsx",
  "components/QrScanner.tsx",
  "components/modals/DeleteConfirmModal.tsx",
  "components/modals/ImportStockModal.tsx",
  "components/modals/MapModal.tsx",
  "components/modals/MemberDeleteModal.tsx",
  "components/modals/StockModal.tsx",
  "components/modals/StructureModal.tsx",
  "components/modals/UserModal.tsx",
];

const INTERDITS: [string, RegExp][] = [
  ["dégradé", /gradient|(?<![\w-])(?:dark:)?(?:from|via|to)-(?:[a-z]+-\d+|white|black|transparent)/],
  ["flou d'arrière-plan", /backdrop-blur/],
  ["fond translucide", /bg-(white|black|slate-\d+)\/\d+|dark:bg-\[#/],
  ["couleur hexadécimale", /#[0-9a-fA-F]{3,8}\b/],
  ["ombre colorée ou forte", /shadow-(md|lg|xl|2xl|[a-z]+-\d+)/],
  [
    "couleur Tailwind nommée",
    /\b(?:bg|text|border|ring|divide|accent|fill|stroke|outline)-(?:slate|gray|zinc|neutral|stone|red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|primary|secondary|accent|emergency)-\d+/,
  ],
];

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? fichiers(chemin) : [chemin];
  });
}

const sources = PERIMETRE.flatMap((d) => (/\.tsx?$/.test(d) ? [join(racine, d)] : fichiers(join(racine, d))))
  .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
  .map((f) => ({ f: f.slice(racine.length + 1), texte: readFileSync(f, "utf8") }));

describe("pages pharmacie (C3a à C3d-2) selon la charte", () => {
  it("le périmètre contient des fichiers", () => expect(sources.length).toBeGreaterThan(10));

  for (const [nom, motif] of INTERDITS) {
    it(`aucun ${nom}`, () => {
      const trouves = sources.filter((s) => motif.test(s.texte)).map((s) => s.f);
      expect(trouves).toEqual([]);
    });
  }
});
