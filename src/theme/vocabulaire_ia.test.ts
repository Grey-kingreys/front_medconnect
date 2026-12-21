import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Garde de la charte : la fonction d'IA oriente, elle ne diagnostique pas.
const racine = join(__dirname, "..");
const manifeste = join(racine, "..", "public", "manifest.json");

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? fichiers(chemin) : [chemin];
  });
}

const sources = [
  ...fichiers(racine).filter(
    (f) => /\.(tsx?|json)$/.test(f) && !f.endsWith("vocabulaire_ia.test.ts"),
  ),
  manifeste,
];

// Les identifiants de code (AutoDiagnostic, createAutoDiagnostic) ne correspondent pas :
// le motif exige un espace ou un tiret et pas de majuscule collée.
const INTERDITS: [string, RegExp][] = [
  ["Diagnostic IA", /diagnostic IA/i],
  ["pré-diagnostic", /pré-diagnostic/i],
  ["auto-diagnostic", /auto[- ]diagnostic(?!s?")/i],
  ["diagnostic préliminaire", /diagnostic préliminaire/i],
];

describe("vocabulaire de la fonction d'IA", () => {
  for (const [nom, motif] of INTERDITS) {
    it(`aucun texte « ${nom} » dans src/ ni dans le manifeste`, () => {
      const trouves = sources.filter((f) => motif.test(readFileSync(f, "utf8")));
      expect(trouves).toEqual([]);
    });
  }
});
