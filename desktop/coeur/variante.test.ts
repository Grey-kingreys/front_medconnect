import { describe, expect, it } from "vitest";
// @ts-expect-error module .mjs des scripts de construction, sans déclaration de types
import { VARIANTES, lireVariante, origines } from "../scripts/variante.mjs";

describe("variantes de l'installateur", () => {
  it("local par défaut, avec l'API locale actuelle", () => {
    expect(lireVariante({}).nom).toBe("local");
    expect(lireVariante({}).apiUrl).toBe("http://127.0.0.1:3101");
  });

  it("dev et prod ont leur API", () => {
    expect(lireVariante({ VARIANTE: "dev" }).apiUrl).toBe("https://back-medconnect.onrender.com");
    expect(lireVariante({ VARIANTE: "prod" }).apiUrl).toBe("https://api.medconnecte.com");
  });

  it("refuse une variante inconnue", () => {
    expect(() => lireVariante({ VARIANTE: "test" })).toThrow(/inconnue/);
  });

  it("local accepte une autre API locale, dev et prod refusent une adresse différente", () => {
    expect(lireVariante({ NEXT_PUBLIC_API_URL: "http://127.0.0.1:3001" }).apiUrl).toBe("http://127.0.0.1:3001");
    expect(() => lireVariante({ VARIANTE: "prod", NEXT_PUBLIC_API_URL: "http://127.0.0.1:3101" })).toThrow(/ne correspond pas/);
    expect(lireVariante({ VARIANTE: "dev", NEXT_PUBLIC_API_URL: "https://back-medconnect.onrender.com" }).nom).toBe("dev");
  });

  it("identités, ports et sorties tous distincts (installables ensemble)", () => {
    const liste = Object.values(VARIANTES) as { appId: string; nomProduit: string; nomPaquet: string; nomInstallateur: string; portBase: number; canalMaj: string; dossierDonnees: string }[];
    for (const cle of ["appId", "nomProduit", "nomPaquet", "nomInstallateur", "portBase", "canalMaj", "dossierDonnees"] as const) {
      expect(new Set(liste.map((v) => v[cle])).size).toBe(liste.length);
    }
    const ports = liste.flatMap((v) => [0, 1, 2].map((i) => v.portBase + i));
    expect(new Set(ports).size).toBe(ports.length);
  });

  it("prod : aucun mot dev ou local dans son identité", () => {
    const { appId, nomProduit, nomPaquet, nomInstallateur } = VARIANTES.prod;
    expect(`${appId} ${nomProduit} ${nomPaquet} ${nomInstallateur}`).not.toMatch(/dev|local/i);
  });

  it("aucun dossier de données ne reprend l'ancien nom « MedConnecte Caisse »", () => {
    for (const v of Object.values(VARIANTES) as { dossierDonnees: string }[]) expect(v.dossierDonnees).not.toBe("MedConnecte Caisse");
  });

  it("origines : trois adresses locales par variante", () => {
    expect(origines(VARIANTES.dev)).toEqual(["http://127.0.0.1:47623", "http://127.0.0.1:47624", "http://127.0.0.1:47625"]);
  });
});
