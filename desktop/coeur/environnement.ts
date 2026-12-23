/**
 * Garde-fou d'environnement : une base de poste appartient à une seule API (local, dev ou prod).
 * L'adresse d'API est enregistrée à la première ouverture ; une base qui porte une autre adresse n'est jamais synchronisée.
 * Table `reglages` (clé `adresseApi`), sans aucune donnée de vente.
 */
import type { Stockage } from "./stockage";

const CLE = "adresseApi";

export const MESSAGE_AUTRE_ENVIRONNEMENT =
  "Les données de ce poste appartiennent à un autre environnement de MedConnecte (une autre adresse de serveur). Pour protéger les ventes, rien n'est envoyé. Installez la version de MedConnecte Caisse qui correspond à ce poste, ou contactez l'assistance.";

/** Adresse réduite à son origine en minuscules (sans chemin ni barre finale) ; texte brut si ce n'est pas une adresse. */
export function normaliserAdresse(adresse: string): string {
  try {
    return new URL(adresse).origin.toLowerCase();
  } catch {
    return adresse.trim().toLowerCase();
  }
}

export type ResultatEnvironnement = { ok: true; premiereOuverture: boolean } | { ok: false; message: string };

/** Première ouverture : enregistre l'adresse. Ensuite : refuse une adresse différente de celle enregistrée. */
export function verifierEnvironnement(s: Stockage, adresseApi: string): ResultatEnvironnement {
  const courante = normaliserAdresse(adresseApi);
  const connue = s.lireUn<{ valeur: string }>("SELECT valeur FROM reglages WHERE cle = ?", [CLE])?.valeur ?? null;
  if (connue === null) {
    s.executer("INSERT OR REPLACE INTO reglages (cle, valeur) VALUES (?, ?)", [CLE, courante]);
    return { ok: true, premiereOuverture: true };
  }
  if (connue !== courante) return { ok: false, message: MESSAGE_AUTRE_ENVIRONNEMENT };
  return { ok: true, premiereOuverture: false };
}
