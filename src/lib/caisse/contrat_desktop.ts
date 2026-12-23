import type { UserProfile } from "../api_auth";
import type {
  BilanCaisse,
  ComptageCaisse,
  LigneComptage,
  MouvementCaisse,
  Referentiels,
  SessionCaisseOuverte,
  TypeMouvementCaisse,
} from "../api_caisse";
import type { Anomalie, OptionsListeAnomalies, PageAnomalies } from "../api_pilotage";
import type {
  CorpsImportDiffere,
  CorpsInventaire,
  CorpsReception,
  CorpsSortieStock,
  Fournisseur,
  ImportDiffere,
  Medicament,
  PageInventaires,
  PageReceptions,
  Inventaire,
  Reception,
  SortieStockEnregistree,
  StockMedicament,
} from "../api_pharmacie";
import type {
  CorpsClientCredit,
  CorpsModifClientCredit,
  CorpsRemboursement,
  FiltreStatutCredit,
  FicheClientCredit,
  ListeCredits,
  ResultatRemboursement,
} from "../api_credit";
import type { CorpsCreationVente, Vente, VentesDuJour } from "../api_ventes";
import type { EtatCaisse } from "./source";

/**
 * Pont exposé par le préchargement Electron. Absent sur le web : c'est le seul test de mode (D438).
 * Les schémas Zod qui valident chaque message vivent dans `contrat_desktop_schemas.ts`, pour que
 * les écrans web n'importent jamais Zod par ce fichier.
 */

/** Réponse enveloppée : une `Error` perd ses propriétés en traversant `contextBridge`. */
export type ReponsePont<T> =
  | { ok: true; data: T; message: string }
  | { ok: false; status: number; message: string; code?: string; details?: unknown };

export interface UtilisateurPoste {
  id: string;
  nom: string;
  structureId: string;
  permissions: string[];
}

export interface EtatPosteDesktop {
  enLigne: boolean;
  /** Vrai seulement après un échec réel de contact avec le serveur. Au démarrage, `enLigne` et `horsLigne` sont faux tous deux. */
  horsLigne: boolean;
  connexionARefaire: boolean;
  nonEnregistre: boolean;
  catalogueDisponible: boolean;
  fileEnAttente: number;
  rejetes: number;
  plageEpuisee: boolean;
  heureFausse: boolean;
  posteDesactive: boolean;
  autrePharmacie: boolean;
  dernierContactLe: string | null;
  photographieLe: string | null;
  /** Message de `moteur.etat().erreur` (envoi bloqué D754, refus 403), null sinon. */
  messageEnvoi: string | null;
  /** L'opération seule que le serveur ne peut pas lire (type et heure, jamais son contenu) : les envois sont arrêtés tant qu'elle n'est pas mise de côté. */
  operationBloquee?: { evenementId: string; type: string; horodatageLocal: string } | null;
  /** Version d'une mise à jour téléchargée, prête à s'installer à la fermeture. Absent ou null : aucune. */
  majPrete?: string | null;
  /** Vrai si la règle autorise l'installation tout de suite (caisse fermée, ventes toutes envoyées). */
  majInstallable?: boolean;
}

export interface CorpsOuverture {
  id: string;
  posteId?: string;
  comptage?: { montantEspeces?: number; coupures?: LigneComptage[] };
}
export interface CorpsComptage {
  id: string;
  moment: "OUVERTURE" | "FERMETURE";
  montantEspeces?: number;
  coupures?: LigneComptage[];
  releves?: { mode: string; montant: number }[];
}
export interface CorpsMouvement {
  id: string;
  type: TypeMouvementCaisse;
  montant: number;
  motif: string;
  mode?: string;
}
export interface CorpsFermeture {
  comptageFermeture?: { id: string; montantEspeces?: number; coupures?: LigneComptage[]; releves?: { mode: string; montant: number }[] };
  commentaire?: string;
}

/** Format du ticket : rouleau de 58 ou 80 mm, ou feuille A4. */
export type FormatTicket = "58" | "80" | "A4";

/** Réglages d'impression de ce poste, gardés dans sa base locale. */
export interface ReglagesPoste {
  /** Nom système de l'imprimante choisie, null tant qu'aucune n'est choisie. */
  imprimante: string | null;
  formatRecu: FormatTicket;
  /** Vrai par défaut dès qu'une imprimante est choisie (D746). */
  impressionAutomatique: boolean;
}

export interface ImprimanteSysteme {
  name: string;
  displayName: string;
  isDefault: boolean;
}

/** Ce que la page « Ce poste » affiche en plus des réglages. */
export interface InfosPoste {
  posteCode: string | null;
  posteLibelle: string | null;
  derniereVenteId: string | null;
  /** Adresse de l'API figée à la construction de l'application (adresse seule). Absent côté base locale, ajouté par le processus principal. */
  adresseApi?: string;
  /** Vrai si les mises à jour se font toutes seules, faux si elles sont manuelles. */
  majAutomatique?: boolean;
  /** Dossier des données de ce poste (base, appareil.json, journal.log), ajouté par le processus principal. */
  dossierDonnees?: string;
}

/** Codes d'échec d'une impression (ReponsePont, `code`). */
export const CODE_IMPRIMANTE_NON_CHOISIE = "IMPRIMANTE_NON_CHOISIE";
export const CODE_IMPRESSION_ECHOUEE = "IMPRESSION_ECHOUEE";
export const MESSAGE_IMPRESSION_ECHOUEE =
  "Le ticket n'a pas pu être imprimé. Vérifiez que l'imprimante est allumée et réessayez. La vente est bien enregistrée.";

/** Fonctions d'un domaine pharmacie du pont (vide tant que le domaine n'a pas de fonction). Chaque fonction rend une `ReponsePont`. */
export type PontDomaine = Record<string, (...args: never[]) => Promise<ReponsePont<unknown>>>;

/** Domaine `stock` du pont : sortie de stock et correction de quantité faites sur le poste (permission `stock:write`). */
export interface PontStock extends PontDomaine {
  sortir(s: string, corps: CorpsSortieStock & { id: string }): Promise<ReponsePont<SortieStockEnregistree>>;
  corriger(
    s: string,
    stockId: string,
    corps: { id: string; lotId?: string; variation: number; motif: string; notes?: string },
  ): Promise<ReponsePont<StockMedicament>>;
  /** Génère le .xlsx du stock local (sans coût) et l'enregistre par une boîte « Enregistrer sous ». */
  exporter(s: string, options: { filtre?: "tous" | "alertes" | "rupture" | "qualifier"; q?: string }): Promise<ReponsePont<ResultatExportStock>>;
  /** Met un fichier Excel de côté (un événement du journal, aucun aperçu, stock local inchangé) : importé au retour du réseau. */
  importerDiffere(s: string, corps: CorpsImportDiffere & { id: string }): Promise<ReponsePont<ImportDiffere>>;
  /** Les 20 derniers imports mis de côté : en attente, envoyés, traités (avec leur résultat) ou refusés. */
  listerImportsDifferes(s: string): Promise<ReponsePont<ImportDiffere[]>>;
}

/** Résultat de l'export du stock sur le poste : `enregistre` est faux si la personne a fermé la boîte sans enregistrer. */
export interface ResultatExportStock {
  enregistre: boolean;
  nomFichier: string;
}

/** Domaine `reception` du pont : livraison avec facture, liste et détail des réceptions récentes (permission `reception:write`). */
export interface PontReception extends PontDomaine {
  enregistrer(s: string, corps: CorpsReception & { id: string }): Promise<ReponsePont<Reception>>;
  lister(s: string, options: { page?: number }): Promise<ReponsePont<PageReceptions>>;
  lire(s: string, receptionId: string): Promise<ReponsePont<Reception>>;
}

/** Domaine `inventaire` du pont : comptage par lot, liste et détail des inventaires récents (permission `inventaire:write`). */
export interface PontInventaire extends PontDomaine {
  enregistrer(s: string, corps: CorpsInventaire & { id: string }): Promise<ReponsePont<Inventaire>>;
  lister(s: string, options: { page?: number }): Promise<ReponsePont<PageInventaires>>;
  lire(s: string, inventaireId: string): Promise<ReponsePont<Inventaire>>;
}

/** Domaine `credit` du pont : cahier de crédit (lecture `credit:read`, écritures `credit:write`). */
export interface PontCredit extends PontDomaine {
  lister(s: string, options: { q?: string; statut?: FiltreStatutCredit; page?: number; parPage?: number }): Promise<ReponsePont<ListeCredits>>;
  lire(s: string, clientId: string): Promise<ReponsePont<FicheClientCredit>>;
  creerClient(s: string, corps: CorpsClientCredit & { id: string }): Promise<ReponsePont<FicheClientCredit>>;
  modifierClient(s: string, clientId: string, corps: CorpsModifClientCredit): Promise<ReponsePont<FicheClientCredit>>;
  modifierDateLimite(s: string, venteId: string, corps: { dateLimite: string | null }): Promise<ReponsePont<FicheClientCredit>>;
  enregistrerRemboursement(s: string, clientId: string, corps: CorpsRemboursement & { id: string }): Promise<ReponsePont<ResultatRemboursement>>;
}

/** Domaine `fournisseur` du pont : liste et création (permission `reception:write`). */
export interface PontFournisseur extends PontDomaine {
  lister(s: string): Promise<ReponsePont<Fournisseur[]>>;
  creer(s: string, corps: { nom: string; telephone?: string }): Promise<ReponsePont<Fournisseur & { cree: boolean }>>;
}

/** Domaine `anomalie` du pont : file des anomalies ouvertes et traitement sur le poste (permission `anomalie:gerer`). */
export interface PontAnomalie extends PontDomaine {
  lister(s: string, options: OptionsListeAnomalies): Promise<ReponsePont<PageAnomalies>>;
  traiter(s: string, anomalieId: string, corps: { commentaire: string }): Promise<ReponsePont<Anomalie>>;
}

/** Champs d'une fiche modifiables hors ligne : prix de la boîte, prix à l'unité, tolérance d'inventaire, notes (null efface). */
export interface ChampsFicheSurs {
  prixUnitaire?: number | null;
  prixUnite?: number | null;
  toleranceInventaire?: number | null;
  notes?: string | null;
}

/** Domaine `fiche` du pont : modifier les champs sûrs d'une fiche, ajouter un médicament au stock (permission `stock:write`). */
export interface PontFiche extends PontDomaine {
  modifier(s: string, stockId: string, champs: ChampsFicheSurs): Promise<ReponsePont<{ fiche: StockMedicament; modifiee: boolean }>>;
  creer(s: string, corps: { id: string; medicamentId: string; prixUnitaire?: number | null; notes?: string | null }): Promise<ReponsePont<{ fiche: StockMedicament; cree: boolean }>>;
}

/** Domaine `catalogue` du pont : recherche dans le catalogue global allégé copié sur le poste (permission `stock:write`). */
export interface PontCatalogue extends PontDomaine {
  rechercher(s: string, recherche: string): Promise<ReponsePont<Medicament[]>>;
}

/** Domaine `poste` du pont : mettre de côté l'opération bloquée à l'envoi (permission `caisse:superviser`). */
export interface PontPoste extends PontDomaine {
  /** L'opération reste enregistrée sur ce poste, n'est plus envoyée, et une opération de remplacement part à sa place. */
  mettreDeCote(s: string, evenementId: string): Promise<ReponsePont<null>>;
}

export interface PontDesktop {
  version: string;
  /** Le rendu ne pousse que le jeton : le processus principal en tire l'identité auprès du serveur (`/auth/me`). */
  definirJeton(jeton: string | null): Promise<void>;
  /** Déconnexion volontaire ou session refusée par le serveur : identité effacée, même hors ligne (D756). `definirJeton(null)` ne l'efface pas. */
  deconnexion(): Promise<void>;
  surDemandeJeton(rappel: () => void): () => void;
  /** Dernier profil confirmé par le serveur, sans jeton, lu en base locale : lecture seule, le rendu ne l'écrit jamais. */
  profil: { lire(): Promise<UserProfile | null> };
  etat(): Promise<EtatPosteDesktop>;
  surEtat(rappel: (e: EtatPosteDesktop) => void): () => void;
  caisse: {
    chargerStock(s: string): Promise<ReponsePont<StockMedicament[]>>;
    chargerReferentiels(s: string): Promise<ReponsePont<Referentiels>>;
    etatCaisse(s: string, u: string): Promise<ReponsePont<EtatCaisse>>;
    creerVente(s: string, corps: CorpsCreationVente, cle: string): Promise<ReponsePont<Vente>>;
    ouvrirSession(s: string, corps: CorpsOuverture): Promise<ReponsePont<SessionCaisseOuverte>>;
    saisirComptage(s: string, sessionId: string, corps: CorpsComptage): Promise<ReponsePont<ComptageCaisse>>;
    enregistrerMouvement(s: string, sessionId: string, corps: CorpsMouvement): Promise<ReponsePont<MouvementCaisse>>;
    getBilan(s: string, sessionId: string): Promise<ReponsePont<BilanCaisse>>;
    fermerSession(s: string, sessionId: string, corps: CorpsFermeture): Promise<ReponsePont<BilanCaisse>>;
    listerVentes(s: string, options: { date?: string; page?: number }): Promise<ReponsePont<VentesDuJour>>;
    getVente(s: string, venteId: string): Promise<ReponsePont<Vente | null>>;
    enregistrerAnnulationServeur(reponse: Vente): Promise<ReponsePont<null>>;
  };
  /** Domaines pharmacie à venir, prêts à recevoir leurs fonctions (absents des anciens préchargements). */
  stock?: PontStock;
  reception?: PontReception;
  fournisseur?: PontFournisseur;
  inventaire?: PontInventaire;
  credit?: PontCredit;
  anomalie?: PontAnomalie;
  fiche?: PontFiche;
  catalogue?: PontCatalogue;
  poste?: PontPoste;
  maj: {
    /** Installe la mise à jour prête et relance l'application ; refusé si une caisse est ouverte ou si des ventes attendent. */
    installer(): Promise<ReponsePont<null>>;
  };
  impression: {
    listerImprimantes(): Promise<ReponsePont<ImprimanteSysteme[]>>;
    lireReglages(): Promise<ReponsePont<ReglagesPoste>>;
    enregistrerReglages(modif: Partial<ReglagesPoste>): Promise<ReponsePont<ReglagesPoste>>;
    lireInfosPoste(): Promise<ReponsePont<InfosPoste>>;
    /** Ouvre le dossier des données de ce poste dans l'explorateur de fichiers. */
    ouvrirDossierDonnees(): Promise<ReponsePont<null>>;
    /** Imprime le ticket de la vente locale sans dialogue, avec l'imprimante et le format réglés. */
    imprimerVente(venteId: string): Promise<ReponsePont<null>>;
    /** Appelé par la fenêtre cachée d'impression quand le reçu est rendu (logo chargé ou replié). */
    signalerPret(): Promise<void>;
  };
}

declare global {
  interface Window {
    medconnecteDesktop?: PontDesktop;
  }
}

export function pontDesktop(): PontDesktop | null {
  return typeof window !== "undefined" && window.medconnecteDesktop ? window.medconnecteDesktop : null;
}
