/**
 * Changement de pharmacie d'un poste (T2). Une base par pharmacie, jamais de suppression :
 * - la base active reste à `<dossier>/caisse.sqlite` (avec `-wal` et `-shm`) ;
 * - les bases des autres pharmacies sont rangées dans `<dossier>/pharmacies/<structureId>/`.
 *
 * Le processus principal écrit `bascule-pharmacie.json` puis redémarre ; au démarrage, avant toute ouverture de la
 * base, `appliquerBascule` déplace les fichiers (système de fichiers injecté, comme `base_illisible`). Chaque étape
 * se reprend après une coupure : le marqueur garde l'étape en cours, un fichier déjà déplacé n'est pas redéplacé,
 * et une destination occupée n'est jamais écrasée (arrêt avec message, aucun fichier perdu).
 */
import path from "node:path";

export const MESSAGE_BASCULE_CONFLIT =
  "Les données de ce poste n'ont pas pu être rangées pour changer de pharmacie : un fichier existe déjà à l'emplacement prévu. Rien n'a été supprimé ni écrasé. Appelez le support.";

const NOM_MARQUEUR = "bascule-pharmacie.json";
const SUFFIXES = ["", "-wal", "-shm"] as const;
/** Identifiants de structure acceptés comme nom de dossier (jamais de séparateur ni de remontée de chemin). */
const IDENTIFIANT = /^[A-Za-z0-9_-]{1,64}$/;

export interface Bascule {
  depuis: string;
  vers: string;
}

interface Marqueur extends Bascule {
  /** `ranger` : base active à ranger ; `ramener` : rangement fini, base de `vers` à ramener. */
  etape: "ranger" | "ramener";
}

export interface FichiersBascule {
  existe(chemin: string): boolean;
  /** Lève si le renommage échoue. Ne doit jamais écraser une destination. */
  renommer(de: string, vers: string): void;
  creerDossier(chemin: string): void;
  /** Contenu texte, ou null si le fichier n'existe pas. */
  lire(chemin: string): string | null;
  /** Écriture atomique (fichier temporaire puis renommage). */
  ecrire(chemin: string, contenu: string): void;
  supprimer(chemin: string): void;
}

export type IssueBascule =
  | { issue: "aucune" }
  | { issue: "faite"; depuis: string; vers: string }
  | { issue: "conflit"; message: string };

/** Vrai si le nom peut servir de dossier de pharmacie. */
export function identifiantValide(id: string): boolean {
  return IDENTIFIANT.test(id);
}

/**
 * Écrit la demande de bascule, à exécuter au prochain démarrage (base fermée). Rend faux, sans rien écrire, si un
 * identifiant ne peut pas servir de nom de dossier : aucune relance ne doit suivre.
 */
export function demanderBascule(dossier: string, bascule: Bascule, fichiers: FichiersBascule, journal: (message: string) => void = () => undefined): boolean {
  if (!identifiantValide(bascule.depuis) || !identifiantValide(bascule.vers) || bascule.depuis === bascule.vers) {
    journal("changement de pharmacie : demande refusée, identifiant de pharmacie invalide");
    return false;
  }
  const marqueur: Marqueur = { depuis: bascule.depuis, vers: bascule.vers, etape: "ranger" };
  fichiers.ecrire(path.join(dossier, NOM_MARQUEUR), JSON.stringify(marqueur));
  return true;
}

function lireMarqueur(contenu: string): Marqueur | null {
  try {
    const brut: unknown = JSON.parse(contenu);
    if (brut === null || typeof brut !== "object") return null;
    const { depuis, vers, etape } = brut as Record<string, unknown>;
    if (typeof depuis !== "string" || typeof vers !== "string") return null;
    if (!identifiantValide(depuis) || !identifiantValide(vers)) return null;
    return { depuis, vers, etape: etape === "ramener" ? "ramener" : "ranger" };
  } catch {
    return null;
  }
}

/**
 * Applique la bascule demandée, s'il y en a une. À appeler avant toute ouverture de la base.
 * `journal` ne reçoit que des noms de structure et des noms de fichier, jamais une donnée de vente.
 */
export function appliquerBascule(dossier: string, fichiers: FichiersBascule, journal: (message: string) => void): IssueBascule {
  const cheminMarqueur = path.join(dossier, NOM_MARQUEUR);
  const contenu = fichiers.lire(cheminMarqueur);
  if (contenu === null) return { issue: "aucune" };

  const marqueur = lireMarqueur(contenu);
  if (marqueur === null || marqueur.depuis === marqueur.vers) {
    // Demande inutilisable : aucun fichier de données n'est touché, seul le marqueur est retiré.
    journal("changement de pharmacie : demande illisible ou sans effet, ignorée");
    fichiers.supprimer(cheminMarqueur);
    return { issue: "aucune" };
  }

  const { depuis, vers } = marqueur;
  const actif = (s: string) => path.join(dossier, `caisse.sqlite${s}`);
  const range = (id: string, s: string) => path.join(dossier, "pharmacies", id, `caisse.sqlite${s}`);
  const conflit = (de: string, vers2: string): IssueBascule => {
    journal(`changement de pharmacie : arrêt, ${path.basename(vers2)} existe déjà (${path.basename(de)} non déplacé) ; aucun fichier n'est modifié`);
    return { issue: "conflit", message: MESSAGE_BASCULE_CONFLIT };
  };

  journal(`changement de pharmacie : de ${depuis} vers ${vers}`);

  if (marqueur.etape === "ranger") {
    fichiers.creerDossier(path.join(dossier, "pharmacies", depuis));
    // Aucun déplacement tant qu'un seul emplacement est occupé.
    for (const s of SUFFIXES) {
      if (fichiers.existe(actif(s)) && fichiers.existe(range(depuis, s))) return conflit(actif(s), range(depuis, s));
    }
    for (const s of SUFFIXES) {
      if (!fichiers.existe(actif(s))) continue;
      fichiers.renommer(actif(s), range(depuis, s));
      journal(`changement de pharmacie : caisse.sqlite${s} rangé pour ${depuis}`);
    }
    fichiers.ecrire(cheminMarqueur, JSON.stringify({ depuis, vers, etape: "ramener" } satisfies Marqueur));
  }

  for (const s of SUFFIXES) {
    if (fichiers.existe(range(vers, s)) && fichiers.existe(actif(s))) return conflit(range(vers, s), actif(s));
  }
  let ramenes = 0;
  for (const s of SUFFIXES) {
    if (!fichiers.existe(range(vers, s))) continue;
    fichiers.renommer(range(vers, s), actif(s));
    ramenes += 1;
  }
  journal(ramenes > 0 ? `changement de pharmacie : base de ${vers} ramenée` : `changement de pharmacie : aucune base rangée pour ${vers}, départ à vide`);
  fichiers.supprimer(cheminMarqueur);
  return { issue: "faite", depuis, vers };
}

/**
 * Garde anti-boucle : un poste lancé juste après une bascule vers `vers` ne rebascule pas vers `vers`
 * (la base ramenée reste rattachée à une autre structure : il faut le support, pas un redémarrage de plus).
 */
export function peutBasculer(auDemarrage: Bascule | null, demande: Bascule): boolean {
  return !(auDemarrage !== null && auDemarrage.vers === demande.vers);
}

/** Boîte d'information avant le redémarrage : `enAttente` = opérations de l'ancienne pharmacie pas encore envoyées. */
export function messageBascule(enAttente: number): string {
  const base = "Ce poste passe à votre pharmacie. Les données de l'autre pharmacie restent sur ce poste.";
  if (enAttente <= 0) return base;
  const operations = enAttente === 1 ? "1 opération pas encore envoyée" : `${enAttente} opérations pas encore envoyées`;
  const verbe = enAttente === 1 ? "partira" : "partiront";
  return `${base} ${operations[0].toUpperCase()}${operations.slice(1)} ${verbe} à la prochaine connexion d'un compte de cette pharmacie.`;
}
