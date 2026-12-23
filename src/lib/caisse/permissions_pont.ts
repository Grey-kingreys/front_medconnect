/**
 * Permission exigée par chaque fonction du pont, par domaine. La passerelle du poste la vérifie avant d'appeler
 * le cœur, avec les permissions du profil confirmé par le serveur (relues hors ligne). Le serveur refait le contrôle
 * au rejeu de l'opération (table `PERMISSIONS_PAR_TYPE` du back) : un droit retiré pendant la coupure la fait rejeter.
 * Une fonction exige TOUTES les permissions listées. Aucune fonction d'un domaine sans permission listée n'existe.
 */
import { schemasPont, type DomainePont } from "./contrat_desktop_schemas";

export const PERMISSION_CAISSE = "caisse:utiliser";

/** Permissions des fonctions de caisse et de vente : `caisse:utiliser`, comme avant. */
const PERMISSIONS_CAISSE: Record<string, readonly string[]> = Object.fromEntries(
  Object.keys(schemasPont).map((nom) => [nom, [PERMISSION_CAISSE] as readonly string[]]),
);

/**
 * Domaines à venir : ajouter ici la permission de chaque fonction en même temps que son schéma, par exemple
 * `reception: { enregistrerReception: ["reception:write"] }`, `stock: { sortirStock: ["stock:write"] }`,
 * `inventaire: { enregistrerInventaire: ["inventaire:write"] }`, `anomalie: { traiterAnomalie: ["anomalie:gerer"] }`,
 * `credit: { enregistrerRemboursement: ["credit:write"] }`.
 */
export const PERMISSIONS_PAR_FONCTION: Record<DomainePont, Record<string, readonly string[]>> = {
  caisse: PERMISSIONS_CAISSE,
  stock: {
    sortir: ["stock:write"],
    corriger: ["stock:write"],
    exporter: ["stock:read"],
    // Comme la route en ligne : stock:read et stock:write ; le droit du mode (reception:write ou inventaire:write) est contrôlé par la passerelle
    importerDiffere: ["stock:read", "stock:write"],
    listerImportsDifferes: ["stock:read", "stock:write"],
  },
  reception: { enregistrer: ["reception:write"], lister: ["reception:write"], lire: ["reception:write"] },
  fournisseur: { lister: ["reception:write"], creer: ["reception:write"] },
  inventaire: { enregistrer: ["inventaire:write"], lister: ["inventaire:write"], lire: ["inventaire:write"] },
  credit: {
    lister: ["credit:read"],
    lire: ["credit:read"],
    creerClient: ["credit:write"],
    modifierClient: ["credit:write"],
    modifierDateLimite: ["credit:write"],
    enregistrerRemboursement: ["credit:write"],
  },
  anomalie: { lister: ["anomalie:gerer"], traiter: ["anomalie:gerer"] },
  // Ajouter un médicament au stock ne demande que stock:write en ligne (POST /pharmacie/stock/:id) : pas de catalogue:write.
  fiche: { modifier: ["stock:write"], creer: ["stock:write"] },
  catalogue: { rechercher: ["stock:write"] },
  // Réservé au titulaire : l'opération mise de côté n'est plus envoyée et le serveur en fait une anomalie.
  poste: { mettreDeCote: ["caisse:superviser"] },
};

/** Permissions exigées par une fonction, ou null si la fonction n'existe pas dans ce domaine. */
export function permissionsRequises(domaine: DomainePont, methode: string): readonly string[] | null {
  const table = PERMISSIONS_PAR_FONCTION[domaine];
  return Object.prototype.hasOwnProperty.call(table, methode) ? table[methode] : null;
}
