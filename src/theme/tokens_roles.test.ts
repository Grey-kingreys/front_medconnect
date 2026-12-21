import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Lit les jetons de rôle dans theme.css (source unique) et vérifie les contrastes WCAG AA.
const css = readFileSync(join(__dirname, "theme.css"), "utf8");

function bloc(selecteur: string): Record<string, string> {
  const echappe = selecteur.replace(/[.[\]"=]/g, "\\$&");
  const m = new RegExp(`(?:^|\\n)${echappe}\\s*\\{([^}]*)\\}`).exec(css);
  if (!m) throw new Error(`Bloc introuvable : ${selecteur}`);
  const vars: Record<string, string> = {};
  for (const [, nom, valeur] of m[1].matchAll(/(--mc-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) vars[nom] = valeur;
  return vars;
}

function jetons(pharmacie: boolean, sombre: boolean): Record<string, string> {
  return {
    ...bloc(":root"),
    ...(sombre ? bloc(".dark") : {}),
    ...(pharmacie ? bloc('[data-theme="pharmacie"]') : {}),
    ...(pharmacie && sombre ? bloc('.dark[data-theme="pharmacie"]') : {}),
  };
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const CAS = [
  { nom: "bleu clair", pharmacie: false, sombre: false },
  { nom: "bleu sombre", pharmacie: false, sombre: true },
  { nom: "pharmacie clair", pharmacie: true, sombre: false },
  { nom: "pharmacie sombre", pharmacie: true, sombre: true },
];

describe.each(CAS)("jetons de rôle, $nom", ({ pharmacie, sombre }) => {
  const t = jetons(pharmacie, sombre);
  const paires: [string, string][] = [
    ["--mc-on-action", "--mc-action"],
    ["--mc-on-action", "--mc-action-hover"],
    ["--mc-on-action", "--mc-danger-fond"],
    ["--mc-texte", "--mc-surface"],
    ["--mc-texte", "--mc-surface-alt"],
    ["--mc-texte-discret", "--mc-surface"],
    ["--mc-texte-discret", "--mc-surface-alt"],
    ["--mc-danger", "--mc-surface"],
    ["--mc-danger", "--mc-danger-soft"],
    ["--mc-texte-action", "--mc-surface"],
    ["--mc-texte-action", "--mc-action-soft"],
    ["--mc-attention-texte", "--mc-surface"],
    ["--mc-attention-texte", "--mc-attention-soft"],
    ["--mc-succes-texte", "--mc-surface"],
    ["--mc-succes-texte", "--mc-succes-soft"],
    ["--mc-neutre", "--mc-surface"],
    ["--mc-neutre", "--mc-neutre-soft"],
  ];
  it.each(paires)("%s sur %s : 4,5:1 minimum", (avant, fond) => {
    expect(t[avant], avant).toBeDefined();
    expect(t[fond], fond).toBeDefined();
    expect(contraste(t[avant], t[fond])).toBeGreaterThanOrEqual(4.5);
  });
});

describe("valeurs de la charte", () => {
  it("action bleue puis verte (600) en pharmacie", () => {
    expect(jetons(false, false)["--mc-action"].toLowerCase()).toBe("#005dba");
    expect(jetons(true, false)["--mc-action"].toLowerCase()).toBe("#007a27");
    expect(jetons(true, false)["--mc-action-hover"].toLowerCase()).toBe("#006320");
  });
  it("texte discret en ardoise 400", () => {
    expect(jetons(false, false)["--mc-texte-discret"].toLowerCase()).toBe("#656b71");
  });
});
