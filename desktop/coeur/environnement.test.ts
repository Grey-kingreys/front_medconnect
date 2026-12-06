import { afterEach, describe, expect, it } from "vitest";
import { MESSAGE_AUTRE_ENVIRONNEMENT, normaliserAdresse, verifierEnvironnement } from "./environnement";
import { migrer } from "./schema";
import type { Stockage } from "./stockage";
import { ouvrirStockage } from "./stockage_sqlite";

const OUVERTS: Stockage[] = [];
function base(): Stockage {
  const s = ouvrirStockage(":memory:");
  OUVERTS.push(s);
  migrer(s);
  return s;
}
afterEach(() => {
  for (const s of OUVERTS.splice(0)) s.fermer();
});

describe("garde-fou d'environnement", () => {
  it("première ouverture : l'adresse est enregistrée", () => {
    const s = base();
    expect(verifierEnvironnement(s, "https://api.medconnecte.com")).toEqual({ ok: true, premiereOuverture: true });
    expect(s.lireUn("SELECT valeur FROM reglages WHERE cle = 'adresseApi'")).toEqual({ valeur: "https://api.medconnecte.com" });
  });

  it("même adresse ensuite (barre finale ou casse comprises) : accepté", () => {
    const s = base();
    verifierEnvironnement(s, "https://api.medconnecte.com");
    expect(verifierEnvironnement(s, "https://API.medconnecte.com/")).toEqual({ ok: true, premiereOuverture: false });
  });

  it("base d'un autre environnement : refusée, adresse enregistrée inchangée, message en français", () => {
    const s = base();
    verifierEnvironnement(s, "http://127.0.0.1:3101");
    const r = verifierEnvironnement(s, "https://api.medconnecte.com");
    expect(r).toEqual({ ok: false, message: MESSAGE_AUTRE_ENVIRONNEMENT });
    expect(MESSAGE_AUTRE_ENVIRONNEMENT).toContain("autre environnement");
    expect(s.lireUn("SELECT valeur FROM reglages WHERE cle = 'adresseApi'")).toEqual({ valeur: "http://127.0.0.1:3101" });
  });

  it("normalise les adresses", () => {
    expect(normaliserAdresse("https://x.test/chemin")).toBe("https://x.test");
  });
});
