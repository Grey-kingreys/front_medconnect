/**
 * Mise de côté d'une opération que le serveur ne peut pas lire (T3, révise D754). L'opération n'est jamais supprimée :
 * elle reste dans le journal du poste avec le statut `MIS_DE_COTE` et n'est plus envoyée. Pour ne pas laisser de trou
 * dans la séquence du poste, une `OPERATION_ECARTEE` la remplace à la même séquence : le serveur l'applique, avance la
 * séquence et crée une anomalie pour le titulaire.
 *
 * Seul un résumé sans donnée de patient part au serveur : le type de l'opération et, pour une vente, son total.
 */
import type { Contexte } from "./contexte";
import { RefusCaisse } from "./refus";
import type { Utilisateur } from "./types_caisse";
import type { MotifBlocage } from "./types_synchro";

export const MESSAGE_OPERATION_PLUS_A_ENVOYER = "Cette opération n'est plus à envoyer.";
export const MESSAGE_OPERATION_DEJA_ECARTEE = "Cette opération de remplacement ne peut pas être mise de côté.";
export const MESSAGE_MISE_DE_COTE = "L'opération est mise de côté sur ce poste. Les envois reprennent.";
const RESUME_MAX = 200;

interface LigneJournal {
  sequence: number;
  type: string;
  corps: string;
  statut: string;
}

/** Résumé sans donnée de patient, de produit ni de personne : le type et le total, pour une vente seulement. */
function resumer(type: string, corps: string): string | undefined {
  if (type !== "VENTE") return undefined;
  let total: unknown;
  try {
    total = (JSON.parse(corps) as { total?: unknown } | null)?.total;
  } catch {
    return undefined;
  }
  return typeof total === "number" && Number.isInteger(total) ? `${type}, total ${total}`.slice(0, RESUME_MAX) : undefined;
}

/**
 * Dans une même transaction : l'opération passe à `MIS_DE_COTE`, puis une `OPERATION_ECARTEE` prend sa séquence, à
 * envoyer. Refuse une opération qui n'est plus à envoyer, et une `OPERATION_ECARTEE` (elle est déjà le remplaçant).
 */
export function mettreDeCoteLocal(c: Contexte, evenementId: string, motif: MotifBlocage, titulaire: Utilisateur): void {
  c.stockage.transaction(() => {
    const ligne = c.stockage.lireUn<LigneJournal>("SELECT sequence, type, corps, statut FROM evenements WHERE evenementId = ?", [evenementId]);
    if (ligne === undefined || ligne === null || ligne.statut !== "A_ENVOYER") {
      throw new RefusCaisse(409, "OPERATION_NON_BLOQUEE", MESSAGE_OPERATION_PLUS_A_ENVOYER);
    }
    if (ligne.type === "OPERATION_ECARTEE") throw new RefusCaisse(409, "OPERATION_DEJA_ECARTEE", MESSAGE_OPERATION_DEJA_ECARTEE);

    c.stockage.executer("UPDATE evenements SET statut = 'MIS_DE_COTE' WHERE evenementId = ? AND statut = 'A_ENVOYER'", [evenementId]);
    const resume = resumer(ligne.type, ligne.corps);
    const corps = { evenementIdEcarte: evenementId, typeEcarte: ligne.type, motif, ...(resume !== undefined ? { resume } : {}) };
    c.stockage.executer(
      "INSERT INTO evenements (sequence, evenementId, type, horodatageLocal, utilisateurId, corps, statut) VALUES (?, ?, 'OPERATION_ECARTEE', ?, ?, ?, 'A_ENVOYER')",
      [ligne.sequence, c.outils.genererId(), c.maintenant(), titulaire.id, JSON.stringify(corps)],
    );
  });
}
