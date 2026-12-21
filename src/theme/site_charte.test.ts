import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, expect, it } from "vitest";

// Garde global (lot C6) : tout le code de src/ suit la charte. Aucun dégradé, flou d'arrière-plan,
// couleur hexadécimale, couleur Tailwind numérotée ni ombre forte. Seuls les jetons sont admis.
const racine = join(__dirname, "..");

// Exceptions explicites, par motif d'interdit. Chaque ligne est justifiée.
const EXCEPTIONS: Record<string, string[]> = {
  // Les métadonnées Next (themeColor, TileColor) exigent des valeurs littérales.
  "couleur hexadécimale": ["app/layout.tsx"],
};

const INTERDITS: [string, RegExp][] = [
  ["dégradé", /gradient|(?<![\w-])(?:dark:)?(?:from|via|to)-(?:[a-z]+-\d+|white|black|transparent)/],
  ["flou d'arrière-plan", /backdrop-blur/],
  ["fond translucide", /bg-(white|black|slate-\d+)\/\d+|dark:bg-\[#/],
  ["couleur hexadécimale", /#[0-9a-fA-F]{3,8}\b/],
  ["ombre colorée ou forte", /shadow-(md|lg|xl|2xl|[a-z]+-\d+)/],
  [
    "couleur Tailwind nommée",
    /\b(?:bg|text|border|ring|divide|accent|fill|stroke|outline|from|via|to|shadow|decoration|placeholder)-(?:slate|gray|zinc|neutral|stone|red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|primary|secondary|accent|emergency)-\d+/,
  ],
];

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? fichiers(chemin) : [chemin];
  });
}

const sources = fichiers(racine)
  .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && !f.includes(`${sep}app${sep}debug${sep}`))
  .map((f) => ({ f: f.slice(racine.length + 1).split(sep).join("/"), texte: readFileSync(f, "utf8") }));

describe("tout le site (C6) selon la charte", () => {
  it("le périmètre contient des fichiers", () => expect(sources.length).toBeGreaterThan(100));

  for (const [nom, motif] of INTERDITS) {
    it(`aucun ${nom}`, () => {
      const exceptions = EXCEPTIONS[nom] ?? [];
      const trouves = sources.filter((s) => !exceptions.includes(s.f) && motif.test(s.texte)).map((s) => s.f);
      expect(trouves).toEqual([]);
    });
  }
});
