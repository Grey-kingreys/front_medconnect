// Fichiers réels pour `traiterBaseIllisible` et la bascule de pharmacie : un renommage, jamais une suppression
// de base ni un écrasement.
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeSync } from "node:fs";
import type { FichiersBase } from "../coeur/base_illisible";
import type { FichiersBascule } from "../coeur/bascule_pharmacie";

export const fichiersReels: FichiersBase = {
  existe: (chemin) => existsSync(chemin),
  renommer(de, vers) {
    // Sous Windows, renameSync remplace une destination existante : on le refuse.
    if (existsSync(vers)) throw new Error("La destination existe déjà.");
    renameSync(de, vers);
  },
};

export const fichiersBasculeReels: FichiersBascule = {
  existe: (chemin) => existsSync(chemin),
  renommer(de, vers) {
    // Sous Windows, renameSync remplace une destination existante : on le refuse.
    if (existsSync(vers)) throw new Error("La destination existe déjà.");
    renameSync(de, vers);
  },
  creerDossier: (chemin) => void mkdirSync(chemin, { recursive: true }),
  lire(chemin) {
    try {
      return readFileSync(chemin, "utf8");
    } catch {
      return null;
    }
  },
  ecrire(chemin, contenu) {
    // Fichier temporaire, fsync, puis renommage : jamais un marqueur à moitié écrit.
    const temporaire = `${chemin}.tmp`;
    const fd = openSync(temporaire, "w");
    try {
      writeSync(fd, contenu);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(temporaire, chemin);
  },
  supprimer: (chemin) => rmSync(chemin, { force: true }),
};
