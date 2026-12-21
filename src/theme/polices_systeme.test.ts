import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Garde de la charte : à l'écran, seule la pile système est utilisée (aucune police téléchargée).
const racine = join(__dirname, "..");

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? fichiers(chemin) : [chemin];
  });
}

const sources = fichiers(racine).filter(
  (f) => /\.(tsx?|css)$/.test(f) && !f.endsWith("polices_systeme.test.ts"),
);

const INTERDITS: [string, RegExp][] = [
  ["next/font/google", /next\/font\/google/],
  ["--font-outfit", /--font-outfit/],
  ["--font-inter", /--font-inter/],
  ["la police Inter", /\bInter\b/],
  ["la police Outfit", /\bOutfit\b/],
];

describe("polices système uniquement", () => {
  for (const [nom, motif] of INTERDITS) {
    it(`aucune référence à ${nom} dans src/`, () => {
      const trouves = sources.filter((f) => motif.test(readFileSync(f, "utf8")));
      expect(trouves).toEqual([]);
    });
  }
});
