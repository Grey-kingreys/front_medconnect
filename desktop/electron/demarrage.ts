// Ouverture de la caisse locale au démarrage : base, contrôle, migrations, identifiant du poste.
// Une base illisible n'est jamais supprimée (D740) ; une base plus récente que l'application ou un
// mode WAL refusé s'arrêtent avec un message, sans rien renommer.
import { app, dialog } from "electron";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { MESSAGE_BASE_ILLISIBLE, traiterBaseIllisible, type ChoixBaseIllisible } from "../coeur/base_illisible";
import { appliquerBascule, type Bascule } from "../coeur/bascule_pharmacie";
import { MESSAGE_BASE_SUSPECTE } from "../coeur/base_suspecte";
import { CoeurCaisse } from "../coeur/coeur";
import { migrer } from "../coeur/schema";
import type { Stockage } from "../coeur/stockage";
import { MESSAGE_POSTE_INCOHERENT, PosteIncoherent, baseSuspecteSurDisque, fixerAppareil, lireAppareilId } from "./appareil";
import { creerJournalFichier, decrireFichiers } from "./journal_fichier";
import { fichiersBasculeReels, fichiersReels } from "./fichiers";
import { ClePerdue, CleIllisible, CoffreIndisponible, obtenirCle } from "./cle_base";
import { coffreElectron } from "./coffre_electron";
import { chiffrerBaseEnClair, estEnClair, examinerFichier, ouvrirStockage } from "../coeur/stockage_sqlite";

const TITRE = process.env.MC_NOM_APP || "MedConnecte Caisse";
const MESSAGE_OUVERTURE_IMPOSSIBLE =
  "La base de la caisse n'a pas pu être ouverte. Elle n'a pas été modifiée. Redémarrez l'ordinateur ou appelez le support.";

const MESSAGE_BASCULE_INTERROMPUE =
  "Le changement de pharmacie de ce poste n'a pas pu être terminé. Aucune donnée n'a été perdue. Redémarrez l'ordinateur ou appelez le support.";

const MESSAGE_CHIFFREMENT_IMPOSSIBLE =
  "La base de la caisse n'a pas pu être chiffrée. Elle n'a pas été perdue : une copie de sauvegarde est gardée dans le dossier de la caisse. Redémarrez l'ordinateur ou appelez le support.";

export interface CaisseOuverte {
  coeur: CoeurCaisse;
  stockage: Stockage;
  /** Dossier des données du poste (userData) : base et appareil.json. */
  dossier: string;
  /** Bascule de pharmacie appliquée à ce démarrage (T2), pour la garde anti-boucle ; null sinon. */
  basculeAuDemarrage: Bascule | null;
}

function arret(message: string): null {
  dialog.showErrorBox(TITRE, message);
  app.exit(1);
  return null;
}

/** Messages écrits pour le vendeur dans le cœur (base plus récente, WAL refusé) : affichés tels quels. */
function messageLisible(erreur: unknown): string {
  const message = erreur instanceof Error ? erreur.message : "";
  return message.startsWith("La base locale") ? message : MESSAGE_OUVERTURE_IMPOSSIBLE;
}

/** `null` : l'application s'arrête (choix du vendeur ou erreur déjà affichée). */
export async function ouvrirCaisse(options: { sansInterface: boolean }): Promise<CaisseOuverte | null> {
  const dossier = app.getPath("userData");
  mkdirSync(dossier, { recursive: true });
  const chemin = path.join(dossier, "caisse.sqlite");

  const demander = async (): Promise<ChoixBaseIllisible> => {
    // Sonde sans interface : aucune boîte à cliquer, le fichier est conservé.
    if (options.sansInterface) return "QUITTER";
    const { response } = await dialog.showMessageBox({
      type: "error",
      title: TITRE,
      message: MESSAGE_BASE_ILLISIBLE,
      buttons: ["Quitter", "Repartir d'une base vide"],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
    });
    return response === 1 ? "REPARTIR" : "QUITTER";
  };

  const journalFichier = creerJournalFichier(dossier);

  // Changement de pharmacie demandé avant le redémarrage (T2) : les fichiers sont fermés, on les déplace d'abord.
  let basculeAuDemarrage: Bascule | null = null;
  try {
    const bascule = appliquerBascule(dossier, fichiersBasculeReels, journalFichier);
    if (bascule.issue === "conflit") {
      if (options.sansInterface) {
        app.exit(1);
        return null;
      }
      return arret(bascule.message);
    }
    if (bascule.issue === "faite") basculeAuDemarrage = { depuis: bascule.depuis, vers: bascule.vers };
  } catch (erreur) {
    // Fichier verrouillé ou disque en défaut : rien n'est supprimé, le marqueur reste et la reprise se fera au prochain démarrage.
    journalFichier(`arrêt : le changement de pharmacie n'a pas pu être terminé (${erreur instanceof Error ? erreur.message : "erreur inconnue"}) ; il sera repris au prochain démarrage`);
    if (options.sansInterface) {
      app.exit(1);
      return null;
    }
    return arret(MESSAGE_BASCULE_INTERROMPUE);
  }

  // Avant toute ouverture de la base : l'état des fichiers tel que le poste les a trouvés.
  const idFichier = lireAppareilId(dossier);
  for (const ligne of decrireFichiers(dossier, idFichier !== null, idFichier)) journalFichier(ligne);

  // Clé de la base (Q12) : coffre du système obligatoire, aucun repli en clair. La clé n'est jamais journalisée.
  const enClair = estEnClair(chemin);
  const baseChiffreeExiste = !enClair && existsSync(chemin) && statSync(chemin).size > 0;
  let cle: string;
  try {
    cle = obtenirCle(dossier, coffreElectron, { baseChiffreeExiste });
  } catch (erreur) {
    if (erreur instanceof CoffreIndisponible || erreur instanceof CleIllisible || erreur instanceof ClePerdue) {
      journalFichier(
        `arrêt : ${erreur instanceof CoffreIndisponible ? "coffre de protection indisponible" : erreur instanceof ClePerdue ? "cle-base.bin absent alors que la base est chiffrée ; aucune clé recréée" : "clé de la base illisible avec ce compte"}`,
      );
      if (options.sansInterface) {
        app.exit(1);
        return null;
      }
      return arret(erreur.message);
    }
    return arret(messageLisible(erreur));
  }

  // Base vue vide avec un -wal alors que appareil.json existe : rien n'est ouvert en écriture ni renommé.
  // Contrôle avant la migration : une base en clair est lue sans clé, une base chiffrée avec.
  let suspecte = false;
  try {
    suspecte = baseSuspecteSurDisque(dossier, enClair ? undefined : cle);
  } catch (erreur) {
    return arret(messageLisible(erreur));
  }
  if (suspecte) {
    journalFichier("arrêt : base vue vide avec un -wal alors que appareil.json existe ; aucun fichier n'est modifié");
    if (options.sansInterface) {
      app.exit(1);
      return null;
    }
    return arret(MESSAGE_BASE_SUSPECTE);
  }

  // Poste installé avant le chiffrement : la base en clair est chiffrée (copie de sauvegarde, contrôle, remplacement).
  if (enClair) {
    try {
      journalFichier("migration : base en clair trouvée, chiffrement en cours (sauvegarde dans sauvegarde-avant-chiffrement)");
      const resultat = await chiffrerBaseEnClair(chemin, cle, path.join(dossier, "sauvegarde-avant-chiffrement"), {
        journal: journalFichier,
      });
      journalFichier(`migration : ${resultat === "chiffree" ? "base chiffrée, sauvegarde supprimée" : `aucun changement (${resultat})`}`);
    } catch (erreur) {
      journalFichier("arrêt : le chiffrement de la base a échoué ; la base d'origine et la sauvegarde sont conservées");
      console.warn("[caisse] chiffrement de la base impossible", erreur instanceof Error ? erreur.message : "");
      return arret(MESSAGE_CHIFFREMENT_IMPOSSIBLE);
    }
  }
  journalFichier("base chiffrée : ouverture avec la clé du poste");

  let stockage: Stockage;
  try {
    const issue = await traiterBaseIllisible(chemin, {
      demander,
      fichiers: fichiersReels,
      horloge: () => new Date(),
      ouvrir: (c) => ouvrirStockage(c, cle),
      examiner: (c) => examinerFichier(c, cle),
    });
    if (issue.issue === "quitter") {
      app.exit(0);
      return null;
    }
    if (issue.issue === "renommage-impossible") return arret(issue.message);
    stockage = issue.stockage;
  } catch (erreur) {
    return arret(messageLisible(erreur));
  }

  try {
    migrer(stockage);
  } catch (erreur) {
    stockage.fermer();
    return arret(messageLisible(erreur));
  }

  const coeur = new CoeurCaisse(stockage, { horloge: () => new Date(), genererId: () => randomUUID() });
  try {
    coeur.purgerImportsFinaux();
  } catch (erreur) {
    // La purge ne doit jamais empêcher le démarrage.
    journalFichier(`purge des imports finaux impossible : ${messageLisible(erreur)}`);
  }
  try {
    const dansBase = coeur.appareilIdConnu();
    const retenu = fixerAppareil(coeur, dossier, (message) => {
      console.warn(`[caisse] ${message}`);
      journalFichier(message);
    });
    let ventes = "inconnu";
    try {
      ventes = String(stockage.lireUn<{ n: number }>("SELECT COUNT(*) AS n FROM ventes")?.n ?? "inconnu");
    } catch {
      // Le comptage ne doit jamais empêcher le démarrage.
    }
    journalFichier(`démarrage : identifiant retenu ${retenu}, identifiant trouvé en base avant ${dansBase ?? "aucun"}, ${ventes} vente(s) locale(s)`);
  } catch (erreur) {
    stockage.fermer();
    if (erreur instanceof PosteIncoherent) {
      // Sonde sans interface : aucune boîte à cliquer, l'arrêt suffit.
      if (options.sansInterface) {
        app.exit(1);
        return null;
      }
      return arret(MESSAGE_POSTE_INCOHERENT);
    }
    return arret(messageLisible(erreur));
  }
  return { coeur, stockage, dossier, basculeAuDemarrage };
}
