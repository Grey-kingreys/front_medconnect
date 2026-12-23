import { describe, expect, it } from "vitest";
import { lireMedicaments } from "./medicaments_ordonnance";

describe("lireMedicaments", () => {
  it("lit la liste déjà déchiffrée renvoyée par l'API", () => {
    const meds = lireMedicaments([{ nom: "Paracétamol", dosage: "500 mg", duree: "5 jours", instructions: "Après le repas" }]);
    expect(meds).toEqual([{ nom: "Paracétamol", dosage: "500 mg", duree: "5 jours", instructions: "Après le repas" }]);
  });

  it("lit aussi un texte JSON (ancien format)", () => {
    expect(lireMedicaments('[{"nom":"Amoxicilline","dosage":"1 g"}]')).toEqual([
      { nom: "Amoxicilline", dosage: "1 g", duree: "", instructions: "" },
    ]);
  });

  it("accepte un médicament donné par son seul nom", () => {
    expect(lireMedicaments(["Ibuprofène"])).toEqual([{ nom: "Ibuprofène", dosage: "", duree: "", instructions: "" }]);
  });

  it("renvoie une liste vide pour une valeur illisible", () => {
    expect(lireMedicaments("pas du json")).toEqual([]);
    expect(lireMedicaments(null)).toEqual([]);
    expect(lireMedicaments({ nom: "seul" })).toEqual([]);
  });

  it("écarte les lignes sans nom", () => {
    expect(lireMedicaments([{ dosage: "1 g" }, { nom: "Doliprane" }])).toEqual([
      { nom: "Doliprane", dosage: "", duree: "", instructions: "" },
    ]);
  });
});
