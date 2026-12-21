/**
 * Opération bloquée à l'envoi : isolement par le moteur, mise de côté par le titulaire (cœur et passerelle),
 * reprise de l'envoi à la même séquence, schéma local (T3, révise D754).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import type { UtilisateurPoste } from "@/lib/caisse/contrat_desktop";
import { MAINTENANT, SUPERVISEUR, VENDEUR, coeurPret, evenements, fermerTout, ouvrirBaseVersion, uuid } from "./aide_tests";
import type { CoeurCaisse } from "./coeur";
import { FauxClient, FauxServeur } from "./fixtures/faux_serveur";
import { peutInstaller } from "./maj_regle";
import { Passerelle, construireEtat } from "./passerelle";
import { migrer } from "./schema";
import type { Stockage } from "./stockage";
import { MESSAGE_ENVOI_BLOQUE, MoteurSynchro } from "./synchro";

afterEach(fermerTout);

const estEnvoi = (m: string, chemin: string) => m === "POST" && chemin.includes("synchro/evenements");

function monter() {
  const { s, c } = coeurPret();
  const serveur = new FauxServeur({ id: "po1", code: "D1", appareilId: c.appareilId() });
  serveur.ouvrirPlage("p1", 1, 500);
  const client = new FauxClient(serveur);
  let n = 0;
  const moteur = new MoteurSynchro(c, client, {
    versionApp: "0.1.0",
    libellePoste: "Comptoir",
    horloge: () => new Date(MAINTENANT),
    genererId: () => uuid(++n, "cccccccc"),
    journal: () => undefined,
  });
  return { s, c, serveur, client, moteur };
}

/** Mouvement de caisse accepté par le serveur ; `fautif` ajoute une clé inconnue : le serveur refuse tout lot qui le contient (400). */
function inserer(s: Stockage, sequence: number, fautif = false, type = "MOUVEMENT_CAISSE", corps?: object): void {
  const bon = { mouvementId: uuid(sequence, "dddddddd"), sessionId: uuid(1, "eeeeeeee"), type: "APPORT", montant: 1000, motif: "Monnaie du jour" };
  s.executer(
    "INSERT INTO evenements (sequence, evenementId, type, horodatageLocal, utilisateurId, corps, statut) VALUES (?, ?, ?, ?, ?, ?, 'A_ENVOYER')",
    [sequence, uuid(sequence, "ffffffff"), type, MAINTENANT, VENDEUR.id, JSON.stringify(corps ?? (fautif ? { ...bon, inconnue: 1 } : bon))],
  );
}

const prochaineSequence = (s: Stockage) => s.lireUn<{ n: number }>("SELECT prochaineSequence AS n FROM etat_poste")?.n;
const statutsPar = (s: Stockage) => evenements(s).map((e) => `${e.sequence}:${e.type}:${e.statut}`);

const SUPERVISEUR_POSTE: UtilisateurPoste = { id: SUPERVISEUR.id, nom: SUPERVISEUR.nom, structureId: "ph1", permissions: ["caisse:utiliser", "caisse:superviser"] };
const VENDEUR_POSTE: UtilisateurPoste = { id: VENDEUR.id, nom: VENDEUR.nom, structureId: "ph1", permissions: ["caisse:utiliser"] };

function passerelle(c: CoeurCaisse, moteur: MoteurSynchro, utilisateur: UtilisateurPoste) {
  const deps = {
    coeur: c,
    apresVente: vi.fn(),
    apresRattachement: vi.fn(),
    etatChange: vi.fn(),
    journal: vi.fn(),
    operationBloquee: () => moteur.etat().operationBloquee,
    apresMiseDeCote: vi.fn(() => moteur.apresMiseDeCote()),
  };
  const p = new Passerelle(deps);
  p.confirmerIdentite(utilisateur);
  return { p, deps };
}

describe("isoler l'opération qui ne passe pas", () => {
  it("lot de 3 dont la deuxième est fautive (400) : la première passe, la deuxième est isolée, rien n'est perdu", async () => {
    const { s, moteur, serveur } = monter();
    inserer(s, 1);
    inserer(s, 2, true);
    inserer(s, 3);

    await moteur.cycle("demarrage");

    expect(statutsPar(s)).toEqual(["1:MOUVEMENT_CAISSE:ENVOYE", "2:MOUVEMENT_CAISSE:A_ENVOYER", "3:MOUVEMENT_CAISSE:A_ENVOYER"]);
    const etat = moteur.etat();
    expect(etat.erreur).toBe(MESSAGE_ENVOI_BLOQUE);
    expect(etat.operationBloquee).toEqual({ evenementId: uuid(2, "ffffffff"), type: "MOUVEMENT_CAISSE", motif: "400", horodatageLocal: MAINTENANT });
    // Jamais de contenu dans l'état.
    expect(JSON.stringify(etat)).not.toContain("Monnaie du jour");
    expect(serveur.ordreApplication).toEqual([1]);
  });

  it("une seule opération en lot fautive (400) : isolée directement", async () => {
    const { s, moteur } = monter();
    inserer(s, 1, true);
    await moteur.cycle("demarrage");
    expect(moteur.etat().operationBloquee).toMatchObject({ evenementId: uuid(1, "ffffffff"), motif: "400" });
    expect(statutsPar(s)).toEqual(["1:MOUVEMENT_CAISSE:A_ENVOYER"]);
  });

  it("413 sur une opération seule : mémorisée avec le motif 413", async () => {
    const { s, moteur, serveur } = monter();
    inserer(s, 1);
    serveur.limiteOctets = 200;
    await moteur.cycle("demarrage");
    expect(moteur.etat().operationBloquee).toMatchObject({ evenementId: uuid(1, "ffffffff"), motif: "413" });
  });

  it("statut de résultat inconnu : l'opération concernée est mémorisée avec le motif STATUT_INCONNU", async () => {
    const { s, moteur, client } = monter();
    inserer(s, 1);
    inserer(s, 2);
    client.forcer = (m, chemin) => {
      if (!estEnvoi(m, chemin)) return undefined;
      const lot = JSON.parse(client.requetes.at(-1)?.corps as string) as { evenements: { evenementId: string; sequence: number }[] };
      const resultats = lot.evenements.map((e) => ({ evenementId: e.evenementId, sequence: e.sequence, statut: e.sequence === 2 ? "NOUVEAU_STATUT" : "APPLIQUE" }));
      return { status: 200, entetes: {}, corps: JSON.stringify({ data: { resultats, sequenceAppliquee: 1, enAttente: 0 }, success: true }) };
    };
    await moteur.cycle("demarrage");
    expect(moteur.etat().operationBloquee).toMatchObject({ evenementId: uuid(2, "ffffffff"), motif: "STATUT_INCONNU" });
    expect(statutsPar(s)).toEqual(["1:MOUVEMENT_CAISSE:ENVOYE", "2:MOUVEMENT_CAISSE:A_ENVOYER"]);
  });

  it("aucune opération bloquée quand tout passe", async () => {
    const { s, moteur } = monter();
    inserer(s, 1);
    await moteur.cycle("demarrage");
    expect(moteur.etat().operationBloquee).toBeNull();
  });

  it("l'état du poste expose le type et l'heure, jamais le motif ni le contenu", async () => {
    const { s, c, moteur } = monter();
    inserer(s, 1, true);
    await moteur.cycle("demarrage");
    const etat = construireEtat(c, moteur.etat(), null);
    expect(etat.operationBloquee).toEqual({ evenementId: uuid(1, "ffffffff"), type: "MOUVEMENT_CAISSE", horodatageLocal: MAINTENANT });
  });
});

describe("mettre l'opération de côté (cœur et passerelle)", () => {
  async function bloquee() {
    const b = monter();
    inserer(b.s, 1);
    inserer(b.s, 2, true);
    inserer(b.s, 3);
    await b.moteur.cycle("demarrage");
    return b;
  }

  it("refusée sans caisse:superviser", async () => {
    const { s, c, moteur } = await bloquee();
    const { p } = passerelle(c, moteur, VENDEUR_POSTE);
    const rep = await p.appeler("mettreDeCote", ["ph1", uuid(2, "ffffffff")], "poste");
    expect(rep).toMatchObject({ ok: false, status: 403, code: "PERMISSION_REFUSEE" });
    expect(statutsPar(s)).toEqual(["1:MOUVEMENT_CAISSE:ENVOYE", "2:MOUVEMENT_CAISSE:A_ENVOYER", "3:MOUVEMENT_CAISSE:A_ENVOYER"]);
  });

  it("refusée pour un autre identifiant que l'opération bloquée", async () => {
    const { s, c, moteur } = await bloquee();
    const { p, deps } = passerelle(c, moteur, SUPERVISEUR_POSTE);
    for (const id of [uuid(3, "ffffffff"), uuid(99, "ffffffff")]) {
      const rep = await p.appeler("mettreDeCote", ["ph1", id], "poste");
      expect(rep).toMatchObject({ ok: false, status: 409, code: "OPERATION_NON_BLOQUEE" });
    }
    expect(deps.apresMiseDeCote).not.toHaveBeenCalled();
    expect(statutsPar(s)).toHaveLength(3);
  });

  it("refusée quand rien n'est bloqué", async () => {
    const { c, moteur } = monter();
    const { p } = passerelle(c, moteur, SUPERVISEUR_POSTE);
    expect(await p.appeler("mettreDeCote", ["ph1", uuid(1, "ffffffff")], "poste")).toMatchObject({ ok: false, status: 409, code: "OPERATION_NON_BLOQUEE" });
  });

  it("un identifiant qui n'est pas un UUID est refusé comme une demande invalide", async () => {
    const { c, moteur } = monter();
    const { p } = passerelle(c, moteur, SUPERVISEUR_POSTE);
    expect(await p.appeler("mettreDeCote", ["ph1", "pas-un-uuid"], "poste")).toMatchObject({ ok: false, status: 400, code: "VALIDATION" });
  });

  it("acceptée : MIS_DE_COTE, OPERATION_ECARTEE à la même séquence, puis l'envoi reprend et le blocage est levé", async () => {
    const { s, c, moteur, serveur } = await bloquee();
    const { p, deps } = passerelle(c, moteur, SUPERVISEUR_POSTE);
    const sequenceAvant = prochaineSequence(s);

    const rep = await p.appeler("mettreDeCote", ["ph1", uuid(2, "ffffffff")], "poste");

    expect(rep).toMatchObject({ ok: true });
    expect(deps.etatChange).toHaveBeenCalled();
    expect(deps.apresMiseDeCote).toHaveBeenCalledTimes(1);
    expect(statutsPar(s)).toEqual([
      "1:MOUVEMENT_CAISSE:ENVOYE",
      "2:MOUVEMENT_CAISSE:MIS_DE_COTE",
      "2:OPERATION_ECARTEE:A_ENVOYER",
      "3:MOUVEMENT_CAISSE:A_ENVOYER",
    ]);
    const ecartee = evenements(s).find((e) => e.type === "OPERATION_ECARTEE");
    expect(ecartee?.utilisateurId).toBe(SUPERVISEUR.id);
    expect(ecartee?.evenementId).not.toBe(uuid(2, "ffffffff"));
    expect(ecartee?.corps).toEqual({ evenementIdEcarte: uuid(2, "ffffffff"), typeEcarte: "MOUVEMENT_CAISSE", motif: "400" });
    // L'opération d'origine reste intacte dans la base du poste.
    expect(evenements(s).find((e) => e.statut === "MIS_DE_COTE")?.corps).toMatchObject({ montant: 1000, motif: "Monnaie du jour", inconnue: 1 });
    expect(prochaineSequence(s)).toBe(sequenceAvant);
    expect(moteur.etat().operationBloquee).toBeNull();

    await moteur.cycle("minuterie");

    expect(statutsPar(s)).toEqual([
      "1:MOUVEMENT_CAISSE:ENVOYE",
      "2:MOUVEMENT_CAISSE:MIS_DE_COTE",
      "2:OPERATION_ECARTEE:ENVOYE",
      "3:MOUVEMENT_CAISSE:ENVOYE",
    ]);
    expect(serveur.ordreApplication).toEqual([1, 2, 3]);
    // Seuls les refus de l'opération fautive (clé « inconnue ») sont notés : l'opération de remplacement est conforme au DTO.
    expect(serveur.ecartsValidation.filter((e) => !e.includes("corps.inconnue"))).toEqual([]);
    const etat = moteur.etat();
    expect(etat.erreur).toBeNull();
    expect(etat.operationBloquee).toBeNull();
    expect(etat.fileEnAttente).toBe(0);
    expect(etat.echecsConsecutifs).toBe(0);
  });

  it("le résumé d'une vente ne garde que le type et le total, jamais un patient ni un produit", async () => {
    const { s, c, moteur } = monter();
    inserer(s, 1, false, "VENTE", {
      venteId: uuid(1, "11111111"),
      sessionId: uuid(1, "eeeeeeee"),
      numeroSecours: 1,
      lignes: [{ stockId: "s1", unite: "BOITE", nombre: 1, prixUnitaire: 100, secret: "Mariama" }],
      paiements: [{ mode: "ESPECES", montant: 5000 }],
      total: 5000,
      ordonnanceVerifiee: false,
      telephonePrescripteur: "+224 600 00 00 00",
    });
    await moteur.cycle("demarrage");
    expect(moteur.etat().operationBloquee).toMatchObject({ type: "VENTE", motif: "400" });
    const { p } = passerelle(c, moteur, SUPERVISEUR_POSTE);
    expect(await p.appeler("mettreDeCote", ["ph1", uuid(1, "ffffffff")], "poste")).toMatchObject({ ok: true });
    const ecartee = evenements(s).find((e) => e.type === "OPERATION_ECARTEE");
    expect(ecartee?.corps).toEqual({ evenementIdEcarte: uuid(1, "ffffffff"), typeEcarte: "VENTE", motif: "400", resume: "VENTE, total 5000" });
    expect(JSON.stringify(ecartee?.corps)).not.toMatch(/Mariama|\+224|s1|lignes/);
  });

  it("une opération déjà mise de côté ne se met pas de côté une seconde fois (cœur)", async () => {
    const { c } = await bloquee();
    c.mettreDeCote(uuid(2, "ffffffff"), "400", SUPERVISEUR);
    expect(() => c.mettreDeCote(uuid(2, "ffffffff"), "400", SUPERVISEUR)).toThrow(/plus à envoyer/);
  });

  it("une opération mise de côté n'est jamais renvoyée, jamais purgée, et ne retient pas une mise à jour", async () => {
    const { s, c, moteur } = await bloquee();
    c.mettreDeCote(uuid(2, "ffffffff"), "400", SUPERVISEUR);
    moteur.apresMiseDeCote();
    expect(c.evenementsAEnvoyer(10).map((e) => e.sequence + ":" + e.type)).toEqual(["2:OPERATION_ECARTEE", "3:MOUVEMENT_CAISSE"]);
    await moteur.cycle("minuterie");
    c.purgerImportsFinaux();
    expect(evenements(s).filter((e) => e.statut === "MIS_DE_COTE")).toHaveLength(1);
    const local = c.etatLocal();
    expect(local.fileEnAttente).toBe(0);
    expect(peutInstaller({ sessionOuverte: false, fileEnAttente: local.fileEnAttente })).toBe(true);
  });
});

describe("schéma local : deux lignes à la même séquence, dont une mise de côté", () => {
  it("une base de la version précédente garde ses événements après la migration", () => {
    const s = ouvrirBaseVersion(10);
    s.executer("INSERT INTO evenements (sequence, evenementId, type, horodatageLocal, utilisateurId, corps, statut, code, message) VALUES (4, 'e4', 'VENTE', '2026-11-03T09:00:00.000Z', 'u1', '{\"total\":1}', 'REJETE', 'X', 'Refusée')");
    s.executer("INSERT INTO evenements (sequence, evenementId, type, horodatageLocal, utilisateurId, corps, statut) VALUES (5, 'e5', 'VENTE', '2026-11-03T09:05:00.000Z', 'u1', '{}', 'A_ENVOYER')");
    migrer(s);
    expect(s.lire("SELECT sequence, evenementId, type, corps, statut, code, message FROM evenements ORDER BY sequence")).toEqual([
      { sequence: 4, evenementId: "e4", type: "VENTE", corps: '{"total":1}', statut: "REJETE", code: "X", message: "Refusée" },
      { sequence: 5, evenementId: "e5", type: "VENTE", corps: "{}", statut: "A_ENVOYER", code: null, message: null },
    ]);
  });

  it("deux lignes actives à la même séquence restent interdites, une mise de côté est permise", () => {
    const s = coeurPret().s;
    const ajouter = (id: string, statut: string) =>
      s.executer("INSERT INTO evenements (sequence, evenementId, type, horodatageLocal, utilisateurId, corps, statut) VALUES (7, ?, 'VENTE', ?, 'u1', '{}', ?)", [id, MAINTENANT, statut]);
    ajouter("a", "MIS_DE_COTE");
    ajouter("b", "A_ENVOYER");
    expect(() => ajouter("c", "ENVOYE")).toThrow();
    expect(() => ajouter("d", "MIS_DE_COTE")).not.toThrow();
    expect(() => ajouter("e", "INCONNU")).toThrow();
  });
});
