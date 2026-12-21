/**
 * Passerelle du pont (PD04a) : tout ce qu'un message du rendu déclenche, sans Electron.
 * `electron/ipc.ts` contrôle l'origine de l'expéditeur puis appelle ce module, qui :
 * valide les arguments (Zod), exige un utilisateur connecté, une pharmacie conforme à celle du poste
 * et le droit propre à la fonction (`permissions_pont.ts` : `caisse:utiliser` pour la caisse, une permission par
 * fonction pour chaque domaine pharmacie à venir), puis appelle le cœur. Un refus du cœur devient une réponse enveloppée
 * (une `Error` perd ses propriétés en traversant `contextBridge`). Le jeton n'entre jamais ici.
 */
import type { Referentiels } from "@/lib/api_caisse";
import type { EtatPosteDesktop, ReponsePont, UtilisateurPoste } from "@/lib/caisse/contrat_desktop";
import { estDomainePont, schemaUtilisateur, schemasParDomaine, type DomainePont, type NomMethodeAnomalie, type NomMethodeCaisse, type NomMethodeCatalogue, type NomMethodeCredit, type NomMethodeFiche, type NomMethodeFournisseur, type NomMethodeInventaire, type NomMethodePoste, type NomMethodeReception, type NomMethodeStock } from "@/lib/caisse/contrat_desktop_schemas";
import { permissionsRequises } from "@/lib/caisse/permissions_pont";
import type { CoeurCaisse, ReponseAnnulation } from "./coeur";
import { messageCorrectionEnregistree, MESSAGE_SORTIE_ENREGISTREE, MESSAGE_SORTIE_REJOUEE } from "./messages_stock";
import { MESSAGE_ANOMALIE_TRAITEE } from "./anomalies_locales";
import { MESSAGE_CLIENT_CREDIT_ENREGISTRE, MESSAGE_CLIENT_CREDIT_MODIFIE, MESSAGE_DATE_LIMITE_ENREGISTREE, MESSAGE_DATE_LIMITE_RETIREE, messageRemboursementEnregistre } from "./credit_locale";
import { MESSAGE_IMPORT_DIFFERE_REJOUE, MESSAGE_IMPORT_MIS_DE_COTE } from "./import_differe_locale";
import { MESSAGE_INVENTAIRE_REJOUE, messageInventaireEnregistre, nombreEcartsAuDelaDeLaTolerance } from "./inventaire_locale";
import { messageReceptionEnregistree, MESSAGE_FOURNISSEUR_ENREGISTRE, MESSAGE_RECEPTION_REJOUEE } from "./reception_locale";
import { MESSAGE_AUCUNE_MODIFICATION, MESSAGE_FICHE_AJOUTEE_HORS_LIGNE, MESSAGE_FICHE_DEJA_PRESENTE, MESSAGE_FICHE_ENREGISTREE_HORS_LIGNE } from "./fiche_edition_locale";
import { MESSAGE_MISE_DE_COTE } from "./mise_de_cote_locale";
import { RefusCaisse } from "./refus";
import type { EtatSynchro } from "./synchro";
import type { MotifBlocage } from "./types_synchro";
import type { Utilisateur } from "./types_caisse";

export const MESSAGE_VALIDATION = "Cette demande n'est pas valide.";
export const MESSAGE_AUTRE_PHARMACIE = "Ce poste est rattaché à une autre pharmacie.";
export const MESSAGE_CATALOGUE_A_CHARGER = "Connectez ce poste à internet une première fois pour charger le catalogue.";
export const MESSAGE_NON_CONNECTE = "Vous n'êtes pas authentifié.";
/** Même texte que le garde de permissions du back. */
export const MESSAGE_PERMISSION_REFUSEE = "Vous n'avez pas la permission d'effectuer cette action.";
export const MESSAGE_FONCTION_ABSENTE = "Cette fonction n'est pas encore disponible sur ce poste.";
export const MESSAGE_OPERATION_NON_BLOQUEE = "Cette opération n'est pas celle qui bloque les envois de ce poste.";
export const MESSAGE_ECHEC_ENREGISTREMENT =
  "L'enregistrement sur ce poste a échoué. Réessayez. Si cela persiste, redémarrez l'application.";

/** Vrai si l'adresse a exactement l'origine du serveur local lancé (`http://127.0.0.1:<port>`). */
export function origineAutorisee(url: string | undefined, origine: string): boolean {
  if (url === undefined || origine === "") return false;
  try {
    return new URL(url).origin === origine;
  } catch {
    return false;
  }
}

/**
 * Identité du poste à partir d'un profil (`data` de `/auth/me`, ou profil local déjà normalisé).
 * Pharmacie : `structure.id`, à défaut `structureId`. Null si un champ manque ou est invalide.
 */
export function identiteDepuisProfil(brut: unknown): UtilisateurPoste | null {
  if (brut === null || typeof brut !== "object") return null;
  const p = brut as Record<string, unknown>;
  const structure = p.structure as { id?: unknown } | undefined;
  const nomComplet = [p.prenom, p.nom].filter((x): x is string => typeof x === "string" && x !== "").join(" ");
  const lu = schemaUtilisateur.safeParse([
    {
      id: p.id,
      nom: nomComplet !== "" ? nomComplet : p.nom,
      structureId: structure?.id ?? p.structureId,
      permissions: p.permissions,
    },
  ]);
  return lu.success ? lu.data[0] : null;
}

const CLES_JETON = new Set(["access_token", "refresh_token", "refreshToken"]);

/** Copie du profil sans aucune clé de jeton, à tout niveau : le profil local n'en garde jamais. */
function sansJeton(valeur: unknown): Record<string, unknown> {
  const copier = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(copier);
    if (v !== null && typeof v === "object") {
      return Object.fromEntries(
        Object.entries(v as Record<string, unknown>)
          .filter(([cle]) => !CLES_JETON.has(cle))
          .map(([cle, x]) => [cle, copier(x)]),
      );
    }
    return v;
  };
  return copier(valeur) as Record<string, unknown>;
}

export interface DepsPasserelle {
  coeur: CoeurCaisse;
  /** Lance un cycle de synchronisation sans l'attendre (après une vente). */
  apresVente(): void;
  /** Annulation du serveur enregistrée sur ce poste : cycle avec photographie forcée, pour le retour du stock (D745). */
  apresAnnulation?(): void;
  /** Le poste vient d'être rattaché à une pharmacie : enregistrement et catalogue à lancer. */
  apresRattachement(): void;
  /** L'état du poste a changé : le rendu doit le relire. */
  etatChange(): void;
  /**
   * Un compte confirmé d'une autre pharmacie veut utiliser ce poste (T2) : le processus principal range la base de
   * `depuis`, redémarre et ramène celle de `vers`. Rend vrai si la bascule est lancée, faux si elle est refusée
   * (garde anti-boucle) : le poste reste alors rattaché à `depuis`. Absent : aucune bascule.
   */
  changerDePharmacie?(bascule: { depuis: string; vers: string }): boolean;
  /**
   * Enregistre un fichier généré par le poste (boîte « Enregistrer sous » du processus principal). Rend faux si la
   * personne a fermé la boîte sans enregistrer. Absent : l'export du stock n'est pas disponible.
   */
  enregistrerFichier?(nomFichier: string, contenu: Buffer): Promise<boolean>;
  /** L'opération seule que le moteur dit bloquée (identifiant et motif), null sinon ou si le moteur n'est pas branché. */
  operationBloquee?(): { evenementId: string; motif: MotifBlocage } | null;
  /** L'opération bloquée vient d'être mise de côté : le moteur lève le blocage et un cycle est lancé sans l'attendre. */
  apresMiseDeCote?(): void;
  /** Journal sans corps, sans jeton, sans donnée de vente. */
  journal(message: string): void;
}

const echec = (status: number, code: string, message: string): ReponsePont<never> => ({ ok: false, status, code, message });
const succes = <T>(data: T, message: string): ReponsePont<T> => ({ ok: true, data, message });

/** Méthodes qui écrivent dans la caisse locale : elles déclenchent la notification d'état. */
const ECRITURES: ReadonlySet<NomMethodeCaisse> = new Set([
  "creerVente",
  "ouvrirSession",
  "saisirComptage",
  "enregistrerMouvement",
  "fermerSession",
  "enregistrerAnnulationServeur",
]);

export class Passerelle {
  private utilisateur: UtilisateurPoste | null = null;

  /** L'identité vient du serveur seulement (`/auth/me` lu par le processus principal), jamais du rendu. */
  constructor(private readonly deps: DepsPasserelle) {
    this.utilisateur = identiteDepuisProfil(deps.coeur.lireProfil());
  }

  utilisateurCourant(): UtilisateurPoste | null {
    return this.utilisateur;
  }

  /** Profil confirmé par le serveur, relu de la base locale pour le rendu hors ligne (lecture seule) ; null si absent. */
  profilLocal(): Record<string, unknown> | null {
    const brut = this.deps.coeur.lireProfil();
    if (brut === null || typeof brut !== "object") return null;
    const profil = sansJeton(brut);
    delete profil.utilisateurId;
    return profil;
  }

  /**
   * Installe l'identité confirmée par le serveur (`donnees` : le champ `data` de `/auth/me`) et la garde en base
   * locale, sans jeton. Le premier compte de pharmacie (droit `caisse:utiliser`) rattache le poste à sa pharmacie
   * (D741) ; un compte d'une autre pharmacie avec ce droit fait basculer le poste (T2), sinon il est gardé mais ne peut rien écrire. Renvoie faux si la réponse n'est
   * pas exploitable : l'identité courante ne change pas.
   */
  confirmerIdentite(donnees: unknown): boolean {
    const u = identiteDepuisProfil(donnees);
    if (u === null) return false;
    const rattachee = this.deps.coeur.structureRattachee();
    if (u.permissions.includes("caisse:utiliser") && rattachee !== null && rattachee !== u.structureId && this.deps.changerDePharmacie) {
      // Le profil du nouveau compte n'est pas écrit dans la base de l'ancienne pharmacie : il le sera dans la sienne.
      if (this.deps.changerDePharmacie({ depuis: rattachee, vers: u.structureId })) {
        this.utilisateur = u;
        this.deps.etatChange();
        return true;
      }
      this.deps.journal("changement de pharmacie refusé : le poste reste rattaché à l'autre pharmacie");
    }
    this.utilisateur = u;
    // Le profil complet de `/auth/me` (type de structure, rôle, etc.) pour le menu hors ligne, jamais un jeton.
    this.deps.coeur.enregistrerProfil({ ...sansJeton(donnees), utilisateurId: u.id });
    if (u.permissions.includes("caisse:utiliser") && this.deps.coeur.structureRattachee() === null) {
      try {
        this.deps.coeur.rattacher({ structureId: u.structureId });
        this.deps.apresRattachement();
      } catch {
        this.deps.journal("rattachement du poste refusé");
      }
    }
    this.deps.etatChange();
    return true;
  }

  /**
   * Déconnexion volontaire, session retirée par le serveur ou jeton d'un autre compte (D756) : plus d'écriture sans
   * nouvelle confirmation, en mémoire comme au redémarrage hors ligne. Les ventes déjà en file restent.
   */
  effacerIdentite(): void {
    this.utilisateur = null;
    this.deps.coeur.effacerProfil();
    this.deps.etatChange();
  }

  /** `domaine` : caisse (par défaut) ou un domaine pharmacie ; une fonction inconnue de son domaine est refusée sans détail. */
  async appeler(nom: string, args: unknown[], domaine: string = "caisse"): Promise<ReponsePont<unknown>> {
    if (!estDomainePont(domaine)) return echec(400, "VALIDATION", MESSAGE_VALIDATION);
    const schemas = schemasParDomaine[domaine];
    if (!Object.prototype.hasOwnProperty.call(schemas, nom)) return echec(400, "VALIDATION", MESSAGE_VALIDATION);
    const lu = schemas[nom].safeParse(args);
    if (!lu.success) return echec(400, "VALIDATION", MESSAGE_VALIDATION);
    const valeurs = lu.data as unknown[];

    const refus = this.controler(domaine, nom, valeurs);
    if (refus !== null) return refus;
    // Une vente à crédit demande aussi credit:write (le serveur le recontrôle au rejeu).
    if (domaine === "caisse" && nom === "creerVente") {
      const corpsVente = valeurs[1] as { clientCreditId?: string; nouveauClientCredit?: unknown; dateLimiteCredit?: string; paiements?: { mode: string }[] };
      const aCredit = Boolean(corpsVente.clientCreditId) || corpsVente.nouveauClientCredit !== undefined || (corpsVente.paiements?.some((p) => p.mode === "CREDIT") ?? false);
      if (aCredit && !(this.utilisateur as UtilisateurPoste).permissions.includes("credit:write")) {
        return echec(403, "PERMISSION_REFUSEE", MESSAGE_PERMISSION_REFUSEE);
      }
    }
    if (domaine === "stock" && nom === "exporter") return this.exporterStock(valeurs);
    if (domaine === "reception") return this.appelerReception(nom as NomMethodeReception, valeurs);
    if (domaine === "credit") return this.appelerCredit(nom as NomMethodeCredit, valeurs);
    if (domaine === "inventaire") return this.appelerInventaire(nom as NomMethodeInventaire, valeurs);
    if (domaine === "fournisseur") return this.appelerFournisseur(nom as NomMethodeFournisseur, valeurs);
    if (domaine === "fiche") return this.appelerFiche(nom as NomMethodeFiche, valeurs);
    if (domaine === "catalogue") return this.appelerCatalogue(nom as NomMethodeCatalogue, valeurs);
    if (domaine === "anomalie") return this.appelerAnomalie(nom as NomMethodeAnomalie, valeurs);
    if (domaine === "poste") return this.appelerPoste(nom as NomMethodePoste, valeurs);
    if (domaine === "stock") return this.appelerStock(nom as NomMethodeStock, valeurs);
    // Les autres domaines pharmacie brancheront leur cœur ici, une fonction à la fois.
    if (domaine !== "caisse") return echec(501, "NON_IMPLEMENTE", MESSAGE_FONCTION_ABSENTE);
    const methode = nom as NomMethodeCaisse;

    try {
      const reponse = this.executer(methode, valeurs, this.utilisateur as UtilisateurPoste);
      if (ECRITURES.has(methode)) this.deps.etatChange();
      // Une ouverture, un comptage, un mouvement ou une fermeture de caisse sont des événements à envoyer comme une vente :
      // sans cela, ils attendaient le prochain battement (jusqu'à 5 min) et l'annulation en ligne restait refusée entre-temps.
      if (methode === "creerVente" || methode === "ouvrirSession" || methode === "saisirComptage" || methode === "enregistrerMouvement" || methode === "fermerSession") {
        this.deps.apresVente();
      }
      if (methode === "enregistrerAnnulationServeur") this.deps.apresAnnulation?.();
      return reponse;
    } catch (e) {
      if (e instanceof RefusCaisse) {
        return { ok: false, status: e.status, code: e.code, message: e.message, details: e.details };
      }
      // Ni message ni corps : seulement le type de l'erreur.
      this.deps.journal(`échec ${methode} : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_ENREGISTREMENT", MESSAGE_ECHEC_ENREGISTREMENT);
    }
  }

  /** Sortie de stock et correction de quantité : écriture locale, puis cycle de synchronisation sans l'attendre. */
  private appelerStock(methode: NomMethodeStock, v: unknown[]): ReponsePont<unknown> {
    const coeur = this.deps.coeur;
    const u = this.utilisateur as UtilisateurPoste;
    const utilisateur: Utilisateur = { id: u.id, nom: u.nom, superviseur: u.permissions.includes("caisse:superviser") };
    try {
      if (methode === "listerImportsDifferes") return succes(coeur.listerImportsDifferes(), "Imports mis de côté sur ce poste.");
      if (methode === "importerDiffere") {
        // Le droit du mode, comme la route en ligne : le serveur le recontrôle au rejeu
        const mode = (v[1] as { mode: string }).mode;
        if (!u.permissions.includes(mode === "livraison" ? "reception:write" : "inventaire:write")) return echec(403, "PERMISSION_REFUSEE", MESSAGE_PERMISSION_REFUSEE);
        const r = coeur.mettreImportDeCote(v[1] as never, utilisateur);
        this.deps.etatChange();
        this.deps.apresVente();
        return succes(r.import, r.dejaMisDeCote ? MESSAGE_IMPORT_DIFFERE_REJOUE : MESSAGE_IMPORT_MIS_DE_COTE);
      }
      let reponse: ReponsePont<unknown>;
      if (methode === "sortir") {
        const sortie = coeur.sortirStock(v[1] as never, utilisateur);
        reponse = succes(sortie, sortie.cree === false ? MESSAGE_SORTIE_REJOUEE : MESSAGE_SORTIE_ENREGISTREE);
      } else {
        const r = coeur.corrigerQuantite(v[1] as string, v[2] as never, utilisateur);
        reponse = succes(r.fiche, messageCorrectionEnregistree(r.variation, r.fiche.quantite));
      }
      this.deps.etatChange();
      this.deps.apresVente();
      return reponse;
    } catch (e) {
      if (e instanceof RefusCaisse) return { ok: false, status: e.status, code: e.code, message: e.message, details: e.details };
      this.deps.journal(`échec stock.${methode} : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_ENREGISTREMENT", MESSAGE_ECHEC_ENREGISTREMENT);
    }
  }

  /** Réception : lecture de l'historique récent, ou écriture locale puis cycle de synchronisation sans l'attendre. */
  private appelerReception(methode: NomMethodeReception, v: unknown[]): ReponsePont<unknown> {
    const coeur = this.deps.coeur;
    const u = this.utilisateur as UtilisateurPoste;
    const utilisateur: Utilisateur = { id: u.id, nom: u.nom, superviseur: u.permissions.includes("caisse:superviser") };
    try {
      if (methode === "lister") return succes(coeur.listerReceptions((v[1] as { page?: number }).page), "Réceptions du poste.");
      if (methode === "lire") return succes(coeur.lireReception(v[1] as string), "Réception trouvée.");
      const r = coeur.enregistrerReception(v[1] as never, utilisateur);
      this.deps.etatChange();
      this.deps.apresVente();
      return succes(r, r.cree === false ? MESSAGE_RECEPTION_REJOUEE : messageReceptionEnregistree(r.lots.length));
    } catch (e) {
      if (e instanceof RefusCaisse) return { ok: false, status: e.status, code: e.code, message: e.message, details: e.details };
      this.deps.journal(`échec reception.${methode} : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_ENREGISTREMENT", MESSAGE_ECHEC_ENREGISTREMENT);
    }
  }

  /** Inventaire : lecture de l'historique récent, ou écriture locale puis cycle de synchronisation sans l'attendre. */
  private appelerInventaire(methode: NomMethodeInventaire, v: unknown[]): ReponsePont<unknown> {
    const coeur = this.deps.coeur;
    const u = this.utilisateur as UtilisateurPoste;
    const utilisateur: Utilisateur = { id: u.id, nom: u.nom, superviseur: u.permissions.includes("caisse:superviser") };
    try {
      if (methode === "lister") return succes(coeur.listerInventaires((v[1] as { page?: number }).page), "Inventaires du poste.");
      if (methode === "lire") return succes(coeur.lireInventaire(v[1] as string), "Inventaire trouvé.");
      const r = coeur.enregistrerInventaire(v[1] as never, utilisateur);
      this.deps.etatChange();
      this.deps.apresVente();
      return succes(r, r.cree === false ? MESSAGE_INVENTAIRE_REJOUE : messageInventaireEnregistre(r.lignes.length, nombreEcartsAuDelaDeLaTolerance(r)));
    } catch (e) {
      if (e instanceof RefusCaisse) return { ok: false, status: e.status, code: e.code, message: e.message, details: e.details };
      this.deps.journal(`échec inventaire.${methode} : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_ENREGISTREMENT", MESSAGE_ECHEC_ENREGISTREMENT);
    }
  }

  /** Cahier de crédit : lectures locales, ou écriture locale puis cycle de synchronisation sans l'attendre. */
  private appelerCredit(methode: NomMethodeCredit, v: unknown[]): ReponsePont<unknown> {
    const coeur = this.deps.coeur;
    const u = this.utilisateur as UtilisateurPoste;
    const utilisateur: Utilisateur = { id: u.id, nom: u.nom, superviseur: u.permissions.includes("caisse:superviser") };
    try {
      if (methode === "lister") return succes(coeur.listerCredits(v[1] as never), "Clients de crédit du poste.");
      if (methode === "lire") return succes(coeur.lireFicheCredit(v[1] as string), "Fiche du client de crédit.");
      let reponse: ReponsePont<unknown>;
      switch (methode) {
        case "creerClient":
          reponse = succes(coeur.creerClientCredit(v[1] as never, utilisateur), MESSAGE_CLIENT_CREDIT_ENREGISTRE);
          break;
        case "modifierClient":
          reponse = succes(coeur.modifierClientCredit(v[1] as string, v[2] as never, utilisateur), MESSAGE_CLIENT_CREDIT_MODIFIE);
          break;
        case "modifierDateLimite": {
          const dateLimite = (v[2] as { dateLimite: string | null }).dateLimite;
          reponse = succes(coeur.modifierDateLimiteCredit(v[1] as string, dateLimite, utilisateur), dateLimite === null ? MESSAGE_DATE_LIMITE_RETIREE : MESSAGE_DATE_LIMITE_ENREGISTREE);
          break;
        }
        default: {
          const r = coeur.enregistrerRemboursementCredit(v[1] as string, v[2] as never, utilisateur);
          reponse = succes(r, messageRemboursementEnregistre(r.resteAPayer));
        }
      }
      this.deps.etatChange();
      this.deps.apresVente();
      return reponse;
    } catch (e) {
      if (e instanceof RefusCaisse) return { ok: false, status: e.status, code: e.code, message: e.message, details: e.details };
      this.deps.journal(`échec credit.${methode} : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_ENREGISTREMENT", MESSAGE_ECHEC_ENREGISTREMENT);
    }
  }

  /** Fiche : modification des champs sûrs ou ajout depuis le catalogue, écriture locale puis cycle de synchronisation sans l'attendre. */
  private appelerFiche(methode: NomMethodeFiche, v: unknown[]): ReponsePont<unknown> {
    const coeur = this.deps.coeur;
    const u = this.utilisateur as UtilisateurPoste;
    const utilisateur: Utilisateur = { id: u.id, nom: u.nom, superviseur: u.permissions.includes("caisse:superviser") };
    try {
      if (methode === "modifier") {
        const r = coeur.modifierFiche(v[1] as string, v[2] as never, utilisateur);
        if (r.modifiee) {
          this.deps.etatChange();
          this.deps.apresVente();
        }
        return succes(r, r.modifiee ? MESSAGE_FICHE_ENREGISTREE_HORS_LIGNE : MESSAGE_AUCUNE_MODIFICATION);
      }
      const r = coeur.creerFiche(v[1] as never, utilisateur);
      if (r.cree) {
        this.deps.etatChange();
        this.deps.apresVente();
      }
      return succes(r, r.cree ? MESSAGE_FICHE_AJOUTEE_HORS_LIGNE : MESSAGE_FICHE_DEJA_PRESENTE);
    } catch (e) {
      if (e instanceof RefusCaisse) return { ok: false, status: e.status, code: e.code, message: e.message, details: e.details };
      this.deps.journal(`échec fiche.${methode} : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_ENREGISTREMENT", MESSAGE_ECHEC_ENREGISTREMENT);
    }
  }

  /** Recherche dans le catalogue global allégé copié sur le poste (lecture seule). */
  private appelerCatalogue(methode: NomMethodeCatalogue, v: unknown[]): ReponsePont<unknown> {
    try {
      return succes(this.deps.coeur.rechercherCatalogue(v[1] as string), "Catalogue du poste.");
    } catch (e) {
      this.deps.journal(`échec catalogue.${methode} : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_LECTURE", MESSAGE_ECHEC_ENREGISTREMENT);
    }
  }

  /** Fournisseurs : liste locale, ou création (écriture locale puis cycle de synchronisation). */
  private appelerFournisseur(methode: NomMethodeFournisseur, v: unknown[]): ReponsePont<unknown> {
    const coeur = this.deps.coeur;
    const u = this.utilisateur as UtilisateurPoste;
    const utilisateur: Utilisateur = { id: u.id, nom: u.nom, superviseur: u.permissions.includes("caisse:superviser") };
    try {
      if (methode === "lister") return succes(coeur.listerFournisseurs(), "Fournisseurs du poste.");
      const f = coeur.creerFournisseur(v[1] as never, utilisateur);
      if (f.cree) {
        this.deps.etatChange();
        this.deps.apresVente();
      }
      return succes(f, MESSAGE_FOURNISSEUR_ENREGISTRE);
    } catch (e) {
      if (e instanceof RefusCaisse) return { ok: false, status: e.status, code: e.code, message: e.message, details: e.details };
      this.deps.journal(`échec fournisseur.${methode} : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_ENREGISTREMENT", MESSAGE_ECHEC_ENREGISTREMENT);
    }
  }

  /** Export du stock local en .xlsx, sans coût, enregistré par le processus principal. */
  private async exporterStock(v: unknown[]): Promise<ReponsePont<unknown>> {
    const enregistrer = this.deps.enregistrerFichier;
    if (enregistrer === undefined) return echec(501, "NON_IMPLEMENTE", MESSAGE_FONCTION_ABSENTE);
    try {
      const { nomFichier, contenu } = this.deps.coeur.preparerExportStock(v[1] as never);
      const enregistre = await enregistrer(nomFichier, contenu);
      return succes({ enregistre, nomFichier }, enregistre ? "Stock exporté." : "Export annulé.");
    } catch (e) {
      if (e instanceof RefusCaisse) return { ok: false, status: e.status, code: e.code, message: e.message, details: e.details };
      this.deps.journal(`échec stock.exporter : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_EXPORT", "Le stock n'a pas pu être exporté. Réessayez.");
    }
  }

  /** Lecture de la file d'anomalies et traitement : écriture locale, puis cycle de synchronisation sans l'attendre. */
  private appelerAnomalie(methode: NomMethodeAnomalie, v: unknown[]): ReponsePont<unknown> {
    const coeur = this.deps.coeur;
    const u = this.utilisateur as UtilisateurPoste;
    const utilisateur: Utilisateur = { id: u.id, nom: u.nom, superviseur: u.permissions.includes("caisse:superviser") };
    try {
      if (methode === "lister") return succes(coeur.listerAnomalies(v[1] as never), "Anomalies du poste.");
      const anomalie = coeur.traiterAnomalie(v[1] as string, (v[2] as { commentaire: string }).commentaire, utilisateur);
      this.deps.etatChange();
      this.deps.apresVente();
      return succes(anomalie, MESSAGE_ANOMALIE_TRAITEE);
    } catch (e) {
      if (e instanceof RefusCaisse) return { ok: false, status: e.status, code: e.code, message: e.message, details: e.details };
      this.deps.journal(`échec anomalie.${methode} : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_ENREGISTREMENT", MESSAGE_ECHEC_ENREGISTREMENT);
    }
  }

  /**
   * Mise de côté de l'opération bloquée (T3) : seule l'opération que le moteur dit bloquée est acceptée, jamais un
   * identifiant choisi par le rendu. Écriture locale en une transaction, puis cycle de synchronisation sans l'attendre.
   */
  private appelerPoste(methode: NomMethodePoste, v: unknown[]): ReponsePont<unknown> {
    const u = this.utilisateur as UtilisateurPoste;
    try {
      const bloquee = this.deps.operationBloquee?.() ?? null;
      if (methode !== "mettreDeCote" || bloquee === null || bloquee.evenementId !== v[1]) {
        throw new RefusCaisse(409, "OPERATION_NON_BLOQUEE", MESSAGE_OPERATION_NON_BLOQUEE);
      }
      const titulaire: Utilisateur = { id: u.id, nom: u.nom, superviseur: true };
      this.deps.coeur.mettreDeCote(bloquee.evenementId, bloquee.motif, titulaire);
      this.deps.apresMiseDeCote?.();
      this.deps.etatChange();
      this.deps.apresVente();
      return succes(null, MESSAGE_MISE_DE_COTE);
    } catch (e) {
      if (e instanceof RefusCaisse) return { ok: false, status: e.status, code: e.code, message: e.message, details: e.details };
      this.deps.journal(`échec poste.${methode} : ${e instanceof Error ? e.name : "inconnue"}`);
      return echec(500, "ECHEC_ENREGISTREMENT", MESSAGE_ECHEC_ENREGISTREMENT);
    }
  }

  /** Utilisateur connecté, pharmacie du poste, droit de la fonction, catalogue : dans cet ordre. */
  private controler(domaine: DomainePont, methode: string, valeurs: unknown[]): ReponsePont<never> | null {
    const u = this.utilisateur;
    if (u === null) return echec(401, "NON_AUTHENTIFIE", MESSAGE_NON_CONNECTE);

    const rattachee = this.deps.coeur.structureRattachee();
    const structureDemandee = methode === "enregistrerAnnulationServeur" ? undefined : (valeurs[0] as string);
    if (structureDemandee !== undefined && rattachee !== null && structureDemandee !== rattachee) {
      return echec(403, "POSTE_AUTRE_PHARMACIE", MESSAGE_AUTRE_PHARMACIE);
    }
    if (rattachee !== null && u.structureId !== rattachee) {
      return echec(403, "POSTE_AUTRE_PHARMACIE", MESSAGE_AUTRE_PHARMACIE);
    }
    // Une fonction absente de la table des permissions est refusée (jamais ouverte par défaut).
    const requises = permissionsRequises(domaine, methode);
    if (requises === null || !requises.every((p) => u.permissions.includes(p))) {
      return echec(403, "PERMISSION_REFUSEE", MESSAGE_PERMISSION_REFUSEE);
    }
    if (rattachee === null) return echec(503, "CATALOGUE_ABSENT", MESSAGE_CATALOGUE_A_CHARGER);
    if (
      (domaine === "stock" || domaine === "fiche" || domaine === "catalogue" || domaine === "anomalie" || domaine === "reception" || domaine === "inventaire" || domaine === "credit" || domaine === "fournisseur" || methode === "chargerStock" || methode === "chargerReferentiels" || methode === "etatCaisse") &&
      !this.deps.coeur.aUnCatalogue()
    ) {
      return echec(503, "CATALOGUE_ABSENT", MESSAGE_CATALOGUE_A_CHARGER);
    }
    return null;
  }

  private executer(methode: NomMethodeCaisse, v: unknown[], u: UtilisateurPoste): ReponsePont<unknown> {
    const coeur = this.deps.coeur;
    const utilisateur: Utilisateur = { id: u.id, nom: u.nom, superviseur: u.permissions.includes("caisse:superviser") };
    switch (methode) {
      case "chargerStock":
        return succes(coeur.lireStock(), "Stock du poste.");
      case "chargerReferentiels": {
        const ref = coeur.lireReferentiels();
        if (ref === null) return echec(503, "CATALOGUE_ABSENT", MESSAGE_CATALOGUE_A_CHARGER);
        return succes(
          { modesPaiement: ref.modesPaiement, coupures: ref.coupures, parametres: ref.parametres } as unknown as Referentiels,
          "Référentiels du poste.",
        );
      }
      case "etatCaisse": {
        const poste = coeur.poste();
        if (poste === null) return echec(503, "CATALOGUE_ABSENT", MESSAGE_CATALOGUE_A_CHARGER);
        return succes({ poste: { ...poste, type: "DESKTOP" as const }, session: coeur.sessionOuverte() }, "Caisse du poste.");
      }
      case "creerVente":
        return succes(
          coeur.enregistrerVente(v[1] as never, v[2] as string, utilisateur),
          "Vente enregistrée sur ce poste.",
        );
      case "ouvrirSession":
        return succes(coeur.ouvrirSession(v[1] as never, utilisateur), "Caisse ouverte.");
      case "saisirComptage":
        return succes(coeur.saisirComptage(v[1] as string, v[2] as never, utilisateur), "Comptage enregistré.");
      case "enregistrerMouvement":
        return succes(coeur.enregistrerMouvement(v[1] as string, v[2] as never, utilisateur), "Mouvement de caisse enregistré.");
      case "getBilan":
        return succes(coeur.bilan(v[1] as string, utilisateur), "Bilan de la caisse.");
      case "fermerSession":
        return succes(coeur.fermerSession(v[1] as string, v[2] as never, utilisateur), "Caisse fermée.");
      case "listerVentes": {
        const options = v[1] as { date?: string; page?: number };
        return succes(coeur.listerVentes(options.date ?? coeur.jour()), "Ventes du poste.");
      }
      case "getVente":
        return succes(coeur.lireVente(v[1] as string), "Vente du poste.");
      case "enregistrerAnnulationServeur":
        coeur.enregistrerAnnulationServeur(v[0] as ReponseAnnulation);
        return succes(null, "Annulation enregistrée sur ce poste.");
    }
  }
}

/** État du poste pour le rendu, calculé à partir du moteur de synchronisation et du cœur. */
export function construireEtat(coeur: CoeurCaisse, moteur: EtatSynchro, utilisateur: UtilisateurPoste | null): EtatPosteDesktop {
  const local = coeur.etatLocal();
  const rattachee = coeur.structureRattachee();
  return {
    enLigne: moteur.etat === "EN_LIGNE",
    horsLigne: moteur.etat === "HORS_LIGNE",
    connexionARefaire: moteur.etat === "CONNEXION_A_REFAIRE",
    nonEnregistre: moteur.etat === "NON_ENREGISTRE",
    catalogueDisponible: coeur.aUnCatalogue(),
    fileEnAttente: moteur.fileEnAttente,
    rejetes: moteur.rejets,
    plageEpuisee: local.plageEpuisee,
    heureFausse: moteur.heureFausse,
    posteDesactive: moteur.posteDesactive,
    autrePharmacie: utilisateur !== null && rattachee !== null && utilisateur.structureId !== rattachee,
    dernierContactLe: moteur.dernierContactLe,
    photographieLe: coeur.etatPourSynchro().photographieLe,
    messageEnvoi: moteur.erreur,
    operationBloquee:
      moteur.operationBloquee === null ? null : { evenementId: moteur.operationBloquee.evenementId, type: moteur.operationBloquee.type, horodatageLocal: moteur.operationBloquee.horodatageLocal },
  };
}
