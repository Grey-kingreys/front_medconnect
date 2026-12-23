import type { Stockage } from "./stockage";

/**
 * Migrations du schéma local, ordonnées. La version est `PRAGMA user_version` :
 * une étape par version, chacune dans sa transaction (D740). Ne jamais modifier une
 * étape déjà livrée : ajouter la suivante.
 */
const ETAPES: string[] = [
  // Version 1.
  `
  CREATE TABLE etat_poste (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    appareilId TEXT,
    structureId TEXT,
    posteId TEXT,
    posteCode TEXT,
    posteLibelle TEXT,
    ordrePointDeVente INTEGER,
    pointDeVenteId TEXT,
    sequenceAppliquee INTEGER NOT NULL DEFAULT 0,
    prochaineSequence INTEGER NOT NULL DEFAULT 1,
    etag TEXT,
    photographieLe TEXT,
    heureServeurEcartMs INTEGER,
    prochainSecours INTEGER NOT NULL DEFAULT 1
  );
  INSERT INTO etat_poste (id) VALUES (1);

  CREATE TABLE pharmacie (id INTEGER PRIMARY KEY CHECK (id = 1), document TEXT NOT NULL);
  CREATE TABLE parametres (id INTEGER PRIMARY KEY CHECK (id = 1), document TEXT NOT NULL);
  CREATE TABLE modes_paiement (id INTEGER PRIMARY KEY CHECK (id = 1), document TEXT NOT NULL);
  CREATE TABLE coupures (id INTEGER PRIMARY KEY CHECK (id = 1), document TEXT NOT NULL);

  CREATE TABLE fiches (
    stockId TEXT PRIMARY KEY,
    document TEXT NOT NULL,
    nom TEXT NOT NULL
  );

  CREATE TABLE plages (
    id TEXT PRIMARY KEY,
    debut INTEGER NOT NULL,
    fin INTEGER NOT NULL,
    dernierUtilise INTEGER
  );

  CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    utilisateurId TEXT NOT NULL,
    utilisateurNom TEXT,
    statut TEXT NOT NULL,
    jourMetier TEXT NOT NULL,
    ouverteLe TEXT NOT NULL,
    fermeeLe TEXT,
    commentaireEcart TEXT,
    adoptee INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE comptages (
    id TEXT PRIMARY KEY,
    sessionId TEXT NOT NULL,
    moment TEXT NOT NULL,
    document TEXT NOT NULL,
    totalEspeces INTEGER NOT NULL,
    auteurId TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE mouvements_caisse (
    id TEXT PRIMARY KEY,
    sessionId TEXT NOT NULL,
    type TEXT NOT NULL,
    mode TEXT NOT NULL,
    montant INTEGER NOT NULL,
    motif TEXT,
    auteurId TEXT NOT NULL,
    horodatage TEXT NOT NULL
  );

  CREATE TABLE ventes (
    id TEXT PRIMARY KEY,
    sequence INTEGER NOT NULL,
    sessionId TEXT NOT NULL,
    jourMetier TEXT NOT NULL,
    numero TEXT NOT NULL,
    total INTEGER NOT NULL,
    document TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE sorties_stock (
    venteId TEXT NOT NULL,
    sequence INTEGER NOT NULL,
    stockId TEXT NOT NULL,
    lotId TEXT,
    quantiteUm INTEGER NOT NULL
  );
  CREATE INDEX sorties_stock_fiche ON sorties_stock (stockId, sequence);

  CREATE TABLE paiements_locaux (
    venteId TEXT NOT NULL,
    sessionId TEXT NOT NULL,
    mode TEXT NOT NULL,
    montant INTEGER NOT NULL
  );

  CREATE TABLE evenements (
    sequence INTEGER PRIMARY KEY,
    evenementId TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL,
    horodatageLocal TEXT NOT NULL,
    utilisateurId TEXT NOT NULL,
    corps TEXT NOT NULL,
    statut TEXT NOT NULL CHECK (statut IN ('A_ENVOYER', 'ENVOYE', 'EN_ATTENTE', 'REJETE')),
    code TEXT,
    message TEXT
  );

  CREATE TABLE profil_local (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    document TEXT NOT NULL,
    utilisateurId TEXT NOT NULL,
    enregistreLe TEXT NOT NULL
  );
  `,
  // Version 2 (PD02b) : caisse ouverte par une vente, bilan figé à la fermeture.
  `
  ALTER TABLE sessions ADD COLUMN ouverteAutomatiquement INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE sessions ADD COLUMN bilanFige TEXT;
  ALTER TABLE ventes ADD COLUMN typePiece TEXT NOT NULL DEFAULT 'VENTE';
  `,
  // Version 3 (PD03) : identifiant de la demande de plage en cours, rejoué tel quel si la réponse s'est perdue (D632).
  `
  ALTER TABLE etat_poste ADD COLUMN plageDemandeeId TEXT;
  `,
  // Version 4 (PD05) : réglages du poste (imprimante, format du ticket, impression automatique), clé et valeur en texte.
  `
  CREATE TABLE reglages (
    cle TEXT PRIMARY KEY,
    valeur TEXT NOT NULL
  );
  `,
  // Version 5 (hors ligne général) : mouvements de stock locaux signés (remplacent sorties_stock) et lots créés
  // sur le poste. Les anciennes sorties deviennent des mouvements négatifs de type VENTE, avec la même séquence.
  `
  CREATE TABLE mouvements_locaux (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sequence INTEGER NOT NULL,
    stockId TEXT NOT NULL,
    lotId TEXT,
    quantiteUm INTEGER NOT NULL,
    type TEXT NOT NULL,
    reference TEXT
  );
  CREATE INDEX mouvements_locaux_fiche ON mouvements_locaux (stockId, sequence);

  CREATE TABLE lots_locaux (
    lotId TEXT PRIMARY KEY,
    stockId TEXT NOT NULL,
    sequence INTEGER NOT NULL,
    numeroLot TEXT,
    dateExpiration TEXT,
    dateReception TEXT NOT NULL,
    coefficientReception INTEGER NOT NULL,
    lotTechnique INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX lots_locaux_fiche ON lots_locaux (stockId, sequence);

  INSERT INTO mouvements_locaux (sequence, stockId, lotId, quantiteUm, type, reference)
    SELECT sequence, stockId, lotId, -quantiteUm, 'VENTE', venteId FROM sorties_stock ORDER BY rowid;
  DROP TABLE sorties_stock;
  `,
  // Version 6 (anomalies hors ligne) : anomalies ouvertes de la dernière photographie (lecture) et anomalies
  // marquées « traitées » sur le poste, pas encore appliquées par le serveur (même règle de séquence que les mouvements).
  `
  CREATE TABLE anomalies_locales (
    id TEXT PRIMARY KEY,
    rang INTEGER NOT NULL,
    document TEXT NOT NULL
  );
  CREATE TABLE anomalies_traitees_locales (
    anomalieId TEXT PRIMARY KEY,
    sequence INTEGER NOT NULL,
    commentaire TEXT NOT NULL,
    traiteeLe TEXT NOT NULL,
    traiteeParId TEXT NOT NULL,
    traiteeParNom TEXT NOT NULL
  );
  `,
  // Version 7 (réception hors ligne) : fournisseurs et réceptions récentes de la dernière photographie (lecture, sans
  // coût), fournisseurs créés et réceptions faites sur le poste pas encore appliqués par le serveur (même règle de séquence).
  `
  CREATE TABLE fournisseurs_photo (
    id TEXT PRIMARY KEY,
    rang INTEGER NOT NULL,
    document TEXT NOT NULL
  );
  CREATE TABLE receptions_photo (
    id TEXT PRIMARY KEY,
    rang INTEGER NOT NULL,
    document TEXT NOT NULL
  );
  CREATE TABLE fournisseurs_locaux (
    id TEXT PRIMARY KEY,
    sequence INTEGER NOT NULL,
    nom TEXT NOT NULL,
    telephone TEXT,
    creeLe TEXT NOT NULL
  );
  CREATE TABLE receptions_locales (
    id TEXT PRIMARY KEY,
    sequence INTEGER NOT NULL,
    recueLe TEXT NOT NULL,
    document TEXT NOT NULL
  );
  `,
  // Version 8 (fiches hors ligne) : catalogue global allégé de la dernière photographie (lecture, ajout d'un médicament
  // au stock), modifications de champs sûrs d'une fiche et fiches créées sur le poste pas encore appliquées par le
  // serveur (même règle de séquence que les mouvements).
  `
  CREATE TABLE medicaments_catalogue (
    id TEXT PRIMARY KEY,
    rang INTEGER NOT NULL,
    document TEXT NOT NULL
  );
  CREATE TABLE fiches_modifiees_locales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sequence INTEGER NOT NULL,
    stockId TEXT NOT NULL,
    champ TEXT NOT NULL,
    valeur TEXT NOT NULL
  );
  CREATE INDEX fiches_modifiees_locales_fiche ON fiches_modifiees_locales (stockId, sequence);
  CREATE TABLE fiches_creees_locales (
    stockId TEXT PRIMARY KEY,
    sequence INTEGER NOT NULL,
    medicamentId TEXT NOT NULL,
    document TEXT NOT NULL
  );
  `,
  // Version 9 (inventaire hors ligne) : inventaires récents de la dernière photographie (lecture, sans coût) et
  // inventaires faits sur le poste pas encore appliqués par le serveur (même règle de séquence que les mouvements).
  `
  CREATE TABLE inventaires_photo (
    id TEXT PRIMARY KEY,
    rang INTEGER NOT NULL,
    document TEXT NOT NULL
  );
  CREATE TABLE inventaires_locales (
    id TEXT PRIMARY KEY,
    sequence INTEGER NOT NULL,
    creeLe TEXT NOT NULL,
    document TEXT NOT NULL
  );
  `,
  // Version 10 (cahier de crédit hors ligne) : clients de la dernière photographie (lecture : prises, remboursements,
  // dates limites, sans coût), puis ce qui a été fait sur le poste et n'est pas encore appliqué par le serveur (même
  // règle de séquence que les mouvements) : clients créés ou modifiés, prises à crédit (la vente est dans `ventes`),
  // remboursements et dates limites.
  `
  CREATE TABLE clients_credit_photo (
    id TEXT PRIMARY KEY,
    rang INTEGER NOT NULL,
    document TEXT NOT NULL
  );
  CREATE TABLE clients_credit_locaux (
    id TEXT PRIMARY KEY,
    sequence INTEGER NOT NULL,
    nomComplet TEXT NOT NULL,
    telephone TEXT,
    note TEXT,
    creeLe TEXT NOT NULL
  );
  CREATE TABLE clients_credit_modifies_locaux (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sequence INTEGER NOT NULL,
    clientId TEXT NOT NULL,
    champ TEXT NOT NULL,
    valeur TEXT NOT NULL
  );
  CREATE TABLE prises_credit_locales (
    venteId TEXT PRIMARY KEY,
    sequence INTEGER NOT NULL,
    clientId TEXT NOT NULL,
    dateLimite TEXT
  );
  CREATE TABLE remboursements_credit_locaux (
    id TEXT PRIMARY KEY,
    sequence INTEGER NOT NULL,
    clientId TEXT NOT NULL,
    montant INTEGER NOT NULL,
    note TEXT,
    verseEnCaisse INTEGER NOT NULL,
    auteurNom TEXT NOT NULL,
    creeLe TEXT NOT NULL
  );
  CREATE TABLE dates_limites_locales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sequence INTEGER NOT NULL,
    venteId TEXT NOT NULL,
    dateLimite TEXT
  );
  `,
  // Version 11 (T3, révise D754) : une opération que le serveur ne peut pas lire est mise de côté par le titulaire
  // (statut MIS_DE_COTE, jamais supprimée) et remplacée à la MÊME séquence par une OPERATION_ECARTEE. La séquence ne
  // peut donc plus être la clé : table reconstruite avec une clé propre, la séquence restant unique parmi les lignes
  // qui ne sont pas mises de côté. Aucune ligne n'est perdue ni modifiée.
  `
  CREATE TABLE evenements_nouveau (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sequence INTEGER NOT NULL,
    evenementId TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL,
    horodatageLocal TEXT NOT NULL,
    utilisateurId TEXT NOT NULL,
    corps TEXT NOT NULL,
    statut TEXT NOT NULL CHECK (statut IN ('A_ENVOYER', 'ENVOYE', 'EN_ATTENTE', 'REJETE', 'MIS_DE_COTE')),
    code TEXT,
    message TEXT
  );
  INSERT INTO evenements_nouveau (sequence, evenementId, type, horodatageLocal, utilisateurId, corps, statut, code, message)
    SELECT sequence, evenementId, type, horodatageLocal, utilisateurId, corps, statut, code, message FROM evenements ORDER BY sequence;
  DROP TABLE evenements;
  ALTER TABLE evenements_nouveau RENAME TO evenements;
  CREATE UNIQUE INDEX evenements_sequence_active ON evenements (sequence) WHERE statut <> 'MIS_DE_COTE';
  `,
];

export const VERSION_SCHEMA = ETAPES.length;

/**
 * Amène la base à la dernière version. Une base plus récente que l'application
 * (mise à jour annulée, application plus ancienne) est refusée sans rien écrire (D740).
 */
export function migrer(stockage: Stockage, versionCible: number = VERSION_SCHEMA): void {
  const actuelle = stockage.lireUn<{ user_version: number }>("PRAGMA user_version")?.user_version ?? 0;
  if (actuelle > VERSION_SCHEMA) {
    throw new Error(
      `La base locale est de version ${actuelle}, plus récente que cette application (version ${VERSION_SCHEMA}). Mettez l'application à jour.`,
    );
  }
  for (let version = actuelle + 1; version <= Math.min(versionCible, VERSION_SCHEMA); version++) {
    stockage.transaction(() => {
      stockage.executer(ETAPES[version - 1]);
      stockage.executer(`PRAGMA user_version = ${version}`);
    });
  }
}
