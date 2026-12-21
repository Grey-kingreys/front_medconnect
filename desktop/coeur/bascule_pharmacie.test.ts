import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fichiersBasculeReels } from "../electron/fichiers";
import {
  MESSAGE_BASCULE_CONFLIT,
  appliquerBascule,
  demanderBascule,
  messageBascule,
  peutBasculer,
  type FichiersBascule,
} from "./bascule_pharmacie";

let dossier = "";
const SUFFIXES = ["", "-wal", "-shm"];
const actif = (suffixe = "") => path.join(dossier, `caisse.sqlite${suffixe}`);
const range = (id: string, suffixe = "") => path.join(dossier, "pharmacies", id, `caisse.sqlite${suffixe}`);
const marqueur = () => path.join(dossier, "bascule-pharmacie.json");

beforeEach(() => {
  dossier = mkdtempSync(path.join(tmpdir(), "mc-bascule-"));
});
afterEach(() => {
  rmSync(dossier, { recursive: true, force: true });
});

/** Base active factice : trois fichiers dont le contenu dit à quelle pharmacie ils sont. */
function poserActive(nom: string): void {
  for (const s of SUFFIXES) writeFileSync(actif(s), `${nom}${s}`);
}
function poserRangee(id: string): void {
  mkdirSync(path.join(dossier, "pharmacies", id), { recursive: true });
  for (const s of SUFFIXES) writeFileSync(range(id, s), `${id}${s}`);
}
const lu = (chemin: string) => readFileSync(chemin, "utf8");
function actifEst(nom: string): boolean {
  return SUFFIXES.every((s) => existsSync(actif(s)) && lu(actif(s)) === `${nom}${s}`);
}

/** Système de fichiers qui lève à la n-ième opération d'écriture (coupure au milieu). */
function coupeAu(n: number): FichiersBascule {
  let compte = 0;
  const passe = () => {
    compte += 1;
    if (compte === n) throw new Error("coupure");
  };
  return {
    ...fichiersBasculeReels,
    renommer: (de, vers) => {
      passe();
      fichiersBasculeReels.renommer(de, vers);
    },
    ecrire: (c, contenu) => {
      passe();
      fichiersBasculeReels.ecrire(c, contenu);
    },
    supprimer: (c) => {
      passe();
      fichiersBasculeReels.supprimer(c);
    },
  };
}

describe("déplacement des bases à la bascule", () => {
  it("sans fichier de bascule : rien ne bouge", () => {
    poserActive("A");
    expect(appliquerBascule(dossier, fichiersBasculeReels, vi.fn())).toEqual({ issue: "aucune" });
    expect(actifEst("A")).toBe(true);
  });

  it("range la base active (avec -wal et -shm) et ramène celle de la pharmacie visée", () => {
    poserActive("A");
    poserRangee("B");
    demanderBascule(dossier, { depuis: "A", vers: "B" }, fichiersBasculeReels);
    const journal = vi.fn();
    expect(appliquerBascule(dossier, fichiersBasculeReels, journal)).toEqual({ issue: "faite", depuis: "A", vers: "B" });
    for (const s of SUFFIXES) {
      expect(lu(range("A", s))).toBe(`A${s}`);
      expect(lu(actif(s))).toBe(`B${s}`);
      expect(existsSync(range("B", s))).toBe(false);
    }
    expect(existsSync(marqueur())).toBe(false);
    expect(journal).toHaveBeenCalled();
  });

  it("pharmacie visée inconnue : le poste part d'une base vide", () => {
    poserActive("A");
    demanderBascule(dossier, { depuis: "A", vers: "B" }, fichiersBasculeReels);
    expect(appliquerBascule(dossier, fichiersBasculeReels, vi.fn())).toMatchObject({ issue: "faite" });
    for (const s of SUFFIXES) {
      expect(existsSync(actif(s))).toBe(false);
      expect(lu(range("A", s))).toBe(`A${s}`);
    }
    expect(existsSync(marqueur())).toBe(false);
  });

  it("un -wal seul (base sans -shm) est déplacé comme les autres", () => {
    writeFileSync(actif(), "A");
    writeFileSync(actif("-wal"), "A-wal");
    demanderBascule(dossier, { depuis: "A", vers: "B" }, fichiersBasculeReels);
    appliquerBascule(dossier, fichiersBasculeReels, vi.fn());
    expect(lu(range("A"))).toBe("A");
    expect(lu(range("A", "-wal"))).toBe("A-wal");
    expect(existsSync(range("A", "-shm"))).toBe(false);
  });

  it("reprend après une coupure à chaque opération, sans rien perdre", () => {
    // Nombre d'opérations d'écriture d'une bascule complète : on coupe à chacune, puis on relance.
    for (let n = 1; n <= 12; n++) {
      rmSync(dossier, { recursive: true, force: true });
      mkdirSync(dossier, { recursive: true });
      poserActive("A");
      poserRangee("B");
      const coupe = coupeAu(n);
      try {
        demanderBascule(dossier, { depuis: "A", vers: "B" }, coupe);
        appliquerBascule(dossier, coupe, vi.fn());
      } catch {
        // La coupure est attendue.
      }
      const demandeEcrite = existsSync(marqueur());
      // Relance normale, deux fois (reprise idempotente).
      appliquerBascule(dossier, fichiersBasculeReels, vi.fn());
      const second = appliquerBascule(dossier, fichiersBasculeReels, vi.fn());
      if (!demandeEcrite && actifEst("A")) {
        // Coupure avant l'écriture de la demande : rien n'a bougé, rien n'est perdu.
        expect(existsSync(range("B"))).toBe(true);
        continue;
      }
      expect(second).toEqual({ issue: "aucune" });
      expect(actifEst("B")).toBe(true);
      for (const s of SUFFIXES) expect(lu(range("A", s))).toBe(`A${s}`);
    }
  });

  it("coupure entre le rangement et le retour : la reprise ne reprend pas les fichiers ramenés", () => {
    poserActive("A");
    poserRangee("B");
    demanderBascule(dossier, { depuis: "A", vers: "B" }, fichiersBasculeReels);
    // Rangement fait, un seul fichier de B ramené, puis arrêt.
    let renommages = 0;
    const coupe: FichiersBascule = {
      ...fichiersBasculeReels,
      renommer: (de, vers) => {
        renommages += 1;
        if (renommages === 5) throw new Error("coupure");
        fichiersBasculeReels.renommer(de, vers);
      },
    };
    expect(() => appliquerBascule(dossier, coupe, vi.fn())).toThrow();
    expect(appliquerBascule(dossier, fichiersBasculeReels, vi.fn())).toMatchObject({ issue: "faite" });
    expect(actifEst("B")).toBe(true);
    for (const s of SUFFIXES) expect(lu(range("A", s))).toBe(`A${s}`);
  });

  it("conflit au rangement : arrêt avec message, aucun fichier perdu ni écrasé", () => {
    poserActive("A");
    poserRangee("A"); // une base rangée existe déjà pour A
    writeFileSync(range("A"), "ANCIENNE-A");
    demanderBascule(dossier, { depuis: "A", vers: "B" }, fichiersBasculeReels);
    const journal = vi.fn();
    expect(appliquerBascule(dossier, fichiersBasculeReels, journal)).toEqual({ issue: "conflit", message: MESSAGE_BASCULE_CONFLIT });
    expect(actifEst("A")).toBe(true);
    expect(lu(range("A"))).toBe("ANCIENNE-A");
    expect(existsSync(marqueur())).toBe(true);
    expect(journal).toHaveBeenCalled();
  });

  it("conflit au retour : la base active n'est pas écrasée", () => {
    // Rangement déjà fait, mais une base occupe l'emplacement actif alors que B est rangée.
    poserRangee("B");
    poserRangee("A");
    writeFileSync(actif(), "INCONNUE");
    writeFileSync(marqueur(), JSON.stringify({ depuis: "A", vers: "B", etape: "ramener" }));
    expect(appliquerBascule(dossier, fichiersBasculeReels, vi.fn())).toMatchObject({ issue: "conflit" });
    expect(lu(actif())).toBe("INCONNUE");
    for (const s of SUFFIXES) expect(lu(range("B", s))).toBe(`B${s}`);
  });

  it("identifiant de pharmacie invalide : rien ne bouge, le marqueur est retiré", () => {
    poserActive("A");
    writeFileSync(marqueur(), JSON.stringify({ depuis: "A", vers: "../x" }));
    expect(appliquerBascule(dossier, fichiersBasculeReels, vi.fn())).toEqual({ issue: "aucune" });
    expect(actifEst("A")).toBe(true);
    expect(existsSync(marqueur())).toBe(false);
  });

  it("marqueur illisible : ignoré et retiré", () => {
    poserActive("A");
    writeFileSync(marqueur(), "pas du json");
    expect(appliquerBascule(dossier, fichiersBasculeReels, vi.fn())).toEqual({ issue: "aucune" });
    expect(actifEst("A")).toBe(true);
    expect(existsSync(marqueur())).toBe(false);
  });

  it("ne laisse que les dossiers prévus à la racine", () => {
    poserActive("A");
    demanderBascule(dossier, { depuis: "A", vers: "B" }, fichiersBasculeReels);
    appliquerBascule(dossier, fichiersBasculeReels, vi.fn());
    expect(readdirSync(dossier).sort()).toEqual(["pharmacies"]);
  });
});

describe("demande de bascule", () => {
  it("un identifiant invalide n'écrit rien et le dit au journal", () => {
    const journal = vi.fn();
    for (const b of [{ depuis: "A", vers: "../x" }, { depuis: "a/b", vers: "B" }, { depuis: "", vers: "B" }, { depuis: "A", vers: "A" }]) {
      expect(demanderBascule(dossier, b, fichiersBasculeReels, journal)).toBe(false);
    }
    expect(existsSync(marqueur())).toBe(false);
    expect(journal).toHaveBeenCalledTimes(4);
  });
  it("un identifiant valide est écrit", () => {
    expect(demanderBascule(dossier, { depuis: "A", vers: "B" }, fichiersBasculeReels)).toBe(true);
    expect(existsSync(marqueur())).toBe(true);
  });
});

describe("aller-retour A vers B vers A", () => {
  it("retrouve les données de A, vente non envoyée comprise", () => {
    poserActive("A");
    writeFileSync(actif("-wal"), "A-wal avec une vente pas encore envoyée");
    demanderBascule(dossier, { depuis: "A", vers: "B" }, fichiersBasculeReels);
    appliquerBascule(dossier, fichiersBasculeReels, vi.fn());
    // B travaille sur sa propre base.
    writeFileSync(actif(), "B");
    writeFileSync(actif("-wal"), "B-wal");
    demanderBascule(dossier, { depuis: "B", vers: "A" }, fichiersBasculeReels);
    appliquerBascule(dossier, fichiersBasculeReels, vi.fn());
    expect(lu(actif())).toBe("A");
    expect(lu(actif("-wal"))).toBe("A-wal avec une vente pas encore envoyée");
    expect(lu(actif("-shm"))).toBe("A-shm");
    expect(lu(range("B"))).toBe("B");
    expect(lu(range("B", "-wal"))).toBe("B-wal");
  });
});

describe("garde anti-boucle", () => {
  it("refuse une seconde bascule vers la pharmacie déjà visée au démarrage", () => {
    expect(peutBasculer({ depuis: "A", vers: "B" }, { depuis: "A", vers: "B" })).toBe(false);
  });
  it("accepte quand le poste n'a pas basculé, ou pour une autre pharmacie", () => {
    expect(peutBasculer(null, { depuis: "A", vers: "B" })).toBe(true);
    expect(peutBasculer({ depuis: "A", vers: "B" }, { depuis: "B", vers: "A" })).toBe(true);
  });
});

describe("message de la boîte d'information", () => {
  it("annonce le changement et rassure sur les données", () => {
    const m = messageBascule(0);
    expect(m).toContain("Ce poste passe à votre pharmacie.");
    expect(m).toContain("Les données de l'autre pharmacie restent sur ce poste");
    expect(m).not.toContain("partiront");
  });
  it("dit combien d'opérations partiront à la prochaine connexion de l'autre pharmacie", () => {
    expect(messageBascule(1)).toContain("1 opération pas encore envoyée");
    expect(messageBascule(3)).toContain("3 opérations pas encore envoyées");
    expect(messageBascule(3)).toContain("partiront à la prochaine connexion d'un compte de cette pharmacie");
  });
  it("aucun tiret cadratin ni demi-cadratin", () => {
    const tirets = new RegExp(`[${String.fromCharCode(0x2013)}${String.fromCharCode(0x2014)}]`);
    expect(messageBascule(2) + MESSAGE_BASCULE_CONFLIT).not.toMatch(tirets);
  });
});
