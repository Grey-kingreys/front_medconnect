import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Lit les sources : le cadre du tableau de bord suit la charte (aucun dégradé, flou, translucide, ombre ni couleur en dur).
const racine = join(__dirname, "..");
const layout = readFileSync(join(racine, "app/dashboard/layout.tsx"), "utf8");
const ui = readFileSync(join(__dirname, "ui.ts"), "utf8");
const menu = ui.slice(ui.indexOf("  menu: {"), ui.indexOf("} as const"));

const INTERDITS: [string, RegExp][] = [
  ["dégradé", /gradient/],
  ["flou d'arrière-plan", /backdrop-blur/],
  ["fond translucide", /bg-(white|black|slate-\d+)\/\d+|dark:bg-\[#/],
  ["couleur hexadécimale", /#[0-9a-fA-F]{3,8}\b/],
  ["ombre", /shadow/],
  ["gris slate", /slate-\d+/],
];

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? fichiers(chemin) : [chemin];
  });
}

describe("cadre du tableau de bord selon la charte", () => {
  for (const [nom, motif] of INTERDITS) {
    it(`aucun ${nom} dans dashboard/layout.tsx`, () => expect(layout).not.toMatch(motif));
    it(`aucun ${nom} dans ui.menu`, () => expect(menu).not.toMatch(motif));
  }

  it("le logo du tableau de bord vient de /images/marque/", () => {
    expect(layout).toContain("LogoMarque");
    expect(layout).not.toMatch(/images\/logo/);
  });

  it("plus aucune référence à l'ancien logo dans src/", () => {
    const ancien = ["/images", "logo.png"].join("/");
    const trouves = fichiers(racine).filter(
      (f) => /\.(tsx?|css)$/.test(f) && !f.endsWith("cadre_charte.test.ts") && readFileSync(f, "utf8").includes(ancien),
    );
    expect(trouves).toEqual([]);
  });
});
