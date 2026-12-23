/** Ligne de médicament d'une ordonnance, telle qu'affichée au patient. */
export interface MedicamentOrdonnance {
  nom: string;
  dosage: string;
  duree: string;
  instructions: string;
}

const texte = (v: unknown): string => (typeof v === "string" ? v : "");

/**
 * Lit les médicaments d'une ordonnance. L'API les renvoie déjà déchiffrés sous forme de liste ;
 * un texte JSON (ancien format) est aussi accepté. Toute valeur illisible donne une liste vide.
 */
export function lireMedicaments(valeur: unknown): MedicamentOrdonnance[] {
  let liste: unknown = valeur;
  if (typeof valeur === "string") {
    try {
      liste = JSON.parse(valeur);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(liste)) return [];
  return liste
    .map((m): MedicamentOrdonnance | null => {
      if (typeof m === "string") return m.trim() ? { nom: m, dosage: "", duree: "", instructions: "" } : null;
      if (!m || typeof m !== "object") return null;
      const o = m as Record<string, unknown>;
      const nom = texte(o.nom).trim();
      if (!nom) return null;
      return { nom, dosage: texte(o.dosage), duree: texte(o.duree), instructions: texte(o.instructions) };
    })
    .filter((m): m is MedicamentOrdonnance => m !== null);
}
