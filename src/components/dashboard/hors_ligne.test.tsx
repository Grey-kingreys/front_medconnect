import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api_auth";
import type { PontDesktop } from "@/lib/caisse/contrat_desktop";
import AlertesPeremption from "./AlertesPeremption";
import ApercuPharmacie from "./ApercuPharmacie";
import ComptoirPharmacie from "./ComptoirPharmacie";
import MargePeriode from "./MargePeriode";
import PilotagePharmacie, { type DroitsPilotage } from "./PilotagePharmacie";

const { poste, api, locale, locale_pharmacie } = vi.hoisted(() => ({
  poste: { suivi: { pont: null, etat: null } as { pont: unknown; etat: { horsLigne: boolean } | null } },
  api: {
    listerVentes: vi.fn(),
    getMyStock: vi.fn(),
    getMyStructure: vi.fn(),
    listerAnomalies: vi.fn(),
    getAlertesPeremption: vi.fn(),
    getRapportMarge: vi.fn(),
  },
  locale: { listerVentes: vi.fn() },
  locale_pharmacie: { chargerStockInfo: vi.fn(), listerAnomalies: vi.fn() },
}));

vi.mock("@/lib/caisse/etat_poste", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/caisse/etat_poste")>()),
  useEtatPoste: () => poste.suivi,
}));
vi.mock("@/lib/caisse/source_active", () => ({ sourceCaisse: () => locale }));
vi.mock("@/lib/caisse/source_pharmacie_active", () => ({ sourcePharmacie: () => locale_pharmacie }));
vi.mock("@/lib/api_ventes", () => ({ listerVentes: api.listerVentes }));
vi.mock("@/lib/api_pharmacie", () => ({ getMyStock: api.getMyStock }));
vi.mock("@/lib/api_structure", () => ({ getMyStructure: api.getMyStructure }));
vi.mock("@/lib/api_pilotage", () => ({
  listerAnomalies: api.listerAnomalies,
  getAlertesPeremption: api.getAlertesPeremption,
  getRapportMarge: api.getRapportMarge,
}));

const reponse = (data: unknown) => ({ data, message: "ok", success: true }) as never;

const EN_LIGNE = { pont: null, etat: null };
const ATTENTE = { pont: {} as PontDesktop, etat: null };
const SUR_POSTE_EN_LIGNE = { pont: {} as PontDesktop, etat: { horsLigne: false } };
const HORS_LIGNE = { pont: {} as PontDesktop, etat: { horsLigne: true } };
const definirPoste = (suivi: unknown) => {
  poste.suivi = suivi as typeof poste.suivi;
};

const journee = (total: number, nombre: number) => ({
  date: "2026-12-07",
  totalJour: total,
  nombre,
  page: 1,
  parPage: 50,
  totalPages: 1,
  ventes:
    nombre === 0
      ? []
      : [
          {
            id: "1",
            numero: "V-1",
            createdAt: "2026-12-07T09:00:00.000Z",
            statut: "VALIDEE",
            total,
            nombreArticles: 1,
            vendeur: { id: "u1", nom: "Keita" },
            clientNom: null,
            typePiece: "VENTE",
            numeroTicket: 1,
            jourMetier: "2026-12-07",
            venteOrigine: null,
            annulation: null,
          },
        ],
});

const ligne = (id: string, nom: string, quantite: number, prixUnitaire?: number) => ({
  id,
  medicamentId: `m-${id}`,
  structureId: "s1",
  quantite,
  disponible: quantite > 0,
  prixUnitaire,
  medicament: { id: `m-${id}`, nom, categorie: "Antalgique", ordonnanceRequise: false, formes: [] },
});

const stockInfo = (stocks: unknown[]) => ({ stocks, alertes: { stockBas: [], rupture: [] } });

const DROITS_PILOTAGE: DroitsPilotage = {
  peutModifier: true,
  peutVoirEquipe: true,
  peutVoirVentes: true,
  peutAnnuler: true,
  peutVoirStock: true,
  peutVoirAnomalies: true,
  peutVoirMarge: true,
};

const aucuneLectureReseau = () => {
  for (const [nom, f] of Object.entries(api)) expect(f, nom).not.toHaveBeenCalled();
};

beforeEach(() => {
  vi.resetAllMocks();
  definirPoste(HORS_LIGNE);
});
afterEach(() => {
  cleanup();
});

describe("ApercuPharmacie hors ligne", () => {
  it("lit le stock du poste, sans appel réseau, et ne demande pas l'équipe", async () => {
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([ligne("a", "Doliprane", 12, 1000), ligne("b", "Amoxicilline", 0, 2500)]));
    render(<ApercuPharmacie structureId="s1" peutVoirStock peutVoirEquipe />);
    await waitFor(() => expect(within(screen.getByRole("group", { name: "Médicaments disponibles" })).getByText("1")).toBeTruthy());
    expect(locale_pharmacie.chargerStockInfo).toHaveBeenCalledWith("s1");
    expect(screen.queryByRole("group", { name: "Membres de l'équipe" })).toBeNull();
    aucuneLectureReseau();
  });

  it("masque la valeur du stock quand aucun prix n'est connu, au lieu d'afficher 0", async () => {
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([ligne("a", "Doliprane", 12), ligne("b", "Ibuprofène", 5)]));
    render(<ApercuPharmacie structureId="s1" peutVoirStock peutVoirEquipe={false} />);
    await screen.findByRole("group", { name: "Médicaments disponibles" });
    expect(screen.queryByRole("group", { name: "Valeur indicative du stock" })).toBeNull();
  });

  it("garde la valeur du stock quand les prix sont connus", async () => {
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([ligne("a", "Doliprane", 12, 1000)]));
    render(<ApercuPharmacie structureId="s1" peutVoirStock peutVoirEquipe={false} />);
    expect(await screen.findByRole("group", { name: "Valeur indicative du stock" })).toBeTruthy();
  });

  it("affiche le message d'erreur existant, sans 0, quand la lecture locale échoue", async () => {
    locale_pharmacie.chargerStockInfo.mockRejectedValue(new Error("base illisible"));
    render(<ApercuPharmacie structureId="s1" peutVoirStock peutVoirEquipe={false} />);
    expect((await screen.findByRole("alert")).textContent).toContain("Les chiffres du stock n'ont pas pu être chargés.");
    expect(screen.queryByRole("group", { name: "Médicaments disponibles" })).toBeNull();
  });

  it("ne lit rien tant que l'état du poste est inconnu", () => {
    definirPoste(ATTENTE);
    render(<ApercuPharmacie structureId="s1" peutVoirStock peutVoirEquipe />);
    expect(locale_pharmacie.chargerStockInfo).not.toHaveBeenCalled();
    aucuneLectureReseau();
  });

  it("en ligne sur le poste, lit l'API comme avant", async () => {
    definirPoste(SUR_POSTE_EN_LIGNE);
    api.getMyStock.mockResolvedValue(reponse(stockInfo([ligne("a", "Doliprane", 12, 1000)])));
    api.getMyStructure.mockResolvedValue(reponse({ membres: [{}, {}] }));
    render(<ApercuPharmacie structureId="s1" peutVoirStock peutVoirEquipe />);
    await waitFor(() => expect(within(screen.getByRole("group", { name: "Membres de l'équipe" })).getByText("2")).toBeTruthy());
    expect(api.getMyStock).toHaveBeenCalledWith("s1");
    expect(locale_pharmacie.chargerStockInfo).not.toHaveBeenCalled();
  });

  it("recharge depuis la bonne source quand l'état change, et ignore la réponse tardive de l'ancienne", async () => {
    definirPoste(SUR_POSTE_EN_LIGNE);
    let finEnLigne: (v: unknown) => void = () => {};
    api.getMyStock.mockReturnValue(new Promise((resolve) => (finEnLigne = resolve)));
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([ligne("a", "Doliprane", 3, 1000), ligne("b", "Vitamine", 4, 500)]));
    const { rerender } = render(<ApercuPharmacie structureId="s1" peutVoirStock peutVoirEquipe={false} />);
    definirPoste(HORS_LIGNE);
    rerender(<ApercuPharmacie structureId="s1" peutVoirStock peutVoirEquipe={false} />);
    await waitFor(() => expect(within(screen.getByRole("group", { name: "Médicaments disponibles" })).getByText("2")).toBeTruthy());
    await act(async () => {
      finEnLigne(reponse(stockInfo([ligne("z", "Ancien", 1, 1)])));
    });
    expect(within(screen.getByRole("group", { name: "Médicaments disponibles" })).getByText("2")).toBeTruthy();
    // Retour en ligne : l'API est relue
    api.getMyStock.mockResolvedValue(reponse(stockInfo([ligne("a", "A", 1, 1), ligne("b", "B", 1, 1), ligne("c", "C", 1, 1)])));
    definirPoste(SUR_POSTE_EN_LIGNE);
    rerender(<ApercuPharmacie structureId="s1" peutVoirStock peutVoirEquipe={false} />);
    await waitFor(() => expect(within(screen.getByRole("group", { name: "Médicaments disponibles" })).getByText("3")).toBeTruthy());
  });
});

describe("PilotagePharmacie hors ligne", () => {
  it("lit ventes, anomalies et stock du poste, sans appel réseau, et masque équipe, marge et péremptions", async () => {
    locale.listerVentes.mockResolvedValue(reponse(journee(12000, 1)));
    locale_pharmacie.listerAnomalies.mockResolvedValue(
      reponse({ anomalies: [], page: 1, parPage: 20, total: 2, ouvertes: 2 }),
    );
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([ligne("a", "Doliprane", 12, 1000)]));
    render(<PilotagePharmacie structureId="s1" droits={DROITS_PILOTAGE} />);
    await waitFor(() => expect(within(screen.getByRole("group", { name: "Anomalies à traiter" })).getByText("2")).toBeTruthy());
    await screen.findByRole("group", { name: "Encaissé aujourd'hui" });
    await screen.findByRole("group", { name: "Médicaments disponibles" });
    expect(locale.listerVentes).toHaveBeenCalledWith("s1", {});
    expect(locale_pharmacie.listerAnomalies).toHaveBeenCalledWith("s1", {});
    expect(screen.queryByRole("group", { name: "Membres actifs" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Marge" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Péremptions à surveiller" })).toBeNull();
    aucuneLectureReseau();
  });

  it("affiche le message d'erreur existant quand les ventes du poste ne se lisent pas", async () => {
    locale.listerVentes.mockRejectedValue(new Error("base illisible"));
    locale_pharmacie.listerAnomalies.mockResolvedValue(reponse({ anomalies: [], page: 1, parPage: 20, total: 0, ouvertes: 0 }));
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([]));
    render(<PilotagePharmacie structureId="s1" droits={DROITS_PILOTAGE} />);
    const alertes = await screen.findAllByRole("alert");
    expect(alertes.some((a) => a.textContent?.includes("Les ventes du jour n'ont pas pu être chargées."))).toBe(true);
    expect(screen.queryByRole("group", { name: "Encaissé aujourd'hui" })).toBeNull();
  });

  it("n'affiche pas un nombre d'anomalies absent comme un zéro", async () => {
    locale.listerVentes.mockResolvedValue(reponse(journee(0, 0)));
    locale_pharmacie.listerAnomalies.mockResolvedValue(reponse({ anomalies: [], page: 1, parPage: 20, total: 0 }));
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([]));
    render(<PilotagePharmacie structureId="s1" droits={DROITS_PILOTAGE} />);
    const carte = await screen.findByRole("group", { name: "Anomalies à traiter" });
    await waitFor(() => expect(within(carte).getByText(/Indisponible/)).toBeTruthy());
  });

  it("ne lit rien tant que l'état du poste est inconnu", () => {
    definirPoste(ATTENTE);
    render(<PilotagePharmacie structureId="s1" droits={DROITS_PILOTAGE} />);
    expect(locale.listerVentes).not.toHaveBeenCalled();
    expect(locale_pharmacie.listerAnomalies).not.toHaveBeenCalled();
    aucuneLectureReseau();
  });

  it("en ligne sur le poste, appelle l'API comme avant", async () => {
    definirPoste(SUR_POSTE_EN_LIGNE);
    api.listerVentes.mockResolvedValue(reponse(journee(0, 0)));
    api.listerAnomalies.mockResolvedValue(reponse({ anomalies: [], page: 1, parPage: 20, total: 0, ouvertes: 0 }));
    api.getMyStructure.mockResolvedValue(reponse({ membres: [{ isActive: true }] }));
    api.getMyStock.mockResolvedValue(reponse(stockInfo([])));
    api.getAlertesPeremption.mockResolvedValue(
      reponse({
        jour: "2026-12-07",
        horizons: [],
        perimes: { nombreLots: 0, valeurVente: null, nombreLotsSansPrix: 0, lots: [] },
        sansDate: { nombreLots: 0 },
      }),
    );
    api.getRapportMarge.mockReturnValue(new Promise(() => {}));
    render(<PilotagePharmacie structureId="s1" droits={DROITS_PILOTAGE} />);
    await screen.findByRole("heading", { name: "Marge" });
    await screen.findByRole("heading", { name: "Péremptions à surveiller" });
    expect(api.listerVentes).toHaveBeenCalledWith("s1");
    expect(api.listerAnomalies).toHaveBeenCalledWith("s1");
    expect(api.getMyStructure).toHaveBeenCalled();
    expect(locale.listerVentes).not.toHaveBeenCalled();
    expect(locale_pharmacie.listerAnomalies).not.toHaveBeenCalled();
  });

  it("recharge les ventes depuis la bonne source quand l'état change", async () => {
    definirPoste(SUR_POSTE_EN_LIGNE);
    api.listerVentes.mockResolvedValue(reponse(journee(5000, 1)));
    api.listerAnomalies.mockResolvedValue(reponse({ anomalies: [], page: 1, parPage: 20, total: 0, ouvertes: 0 }));
    api.getMyStock.mockResolvedValue(reponse(stockInfo([])));
    locale.listerVentes.mockResolvedValue(reponse(journee(7000, 1)));
    locale_pharmacie.listerAnomalies.mockResolvedValue(reponse({ anomalies: [], page: 1, parPage: 20, total: 0, ouvertes: 0 }));
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([]));
    const droits = { ...DROITS_PILOTAGE, peutVoirEquipe: false, peutVoirMarge: false, peutVoirStock: false };
    const { rerender } = render(<PilotagePharmacie structureId="s1" droits={droits} />);
    await waitFor(() => expect(api.listerVentes).toHaveBeenCalledTimes(1));
    definirPoste(HORS_LIGNE);
    rerender(<PilotagePharmacie structureId="s1" droits={droits} />);
    await waitFor(() => expect(locale.listerVentes).toHaveBeenCalledTimes(1));
    definirPoste(SUR_POSTE_EN_LIGNE);
    rerender(<PilotagePharmacie structureId="s1" droits={droits} />);
    await waitFor(() => expect(api.listerVentes).toHaveBeenCalledTimes(2));
  });
});

describe("ComptoirPharmacie hors ligne", () => {
  const droits = {
    peutVendre: true,
    peutVoirVentes: true,
    peutVoirOrdonnances: false,
    peutVoirStock: true,
    peutVoirEquipe: true,
  };

  it("lit les ventes et le stock du poste, sans appel réseau, et sans équipe", async () => {
    locale.listerVentes.mockResolvedValue(reponse(journee(4500, 1)));
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([ligne("a", "Doliprane", 12, 1000)]));
    render(<ComptoirPharmacie structureId="s1" utilisateurId="u1" droits={droits} />);
    await screen.findByRole("group", { name: "Montant de mes ventes" });
    await screen.findByRole("group", { name: "Médicaments disponibles" });
    expect(locale.listerVentes).toHaveBeenCalledWith("s1", {});
    expect(screen.queryByRole("group", { name: "Membres de l'équipe" })).toBeNull();
    aucuneLectureReseau();
  });

  it("affiche le message d'erreur existant, sans 0, quand les ventes du poste ne se lisent pas", async () => {
    locale.listerVentes.mockRejectedValue(new Error("base illisible"));
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([]));
    render(<ComptoirPharmacie structureId="s1" utilisateurId="u1" droits={droits} />);
    const alertes = await screen.findAllByRole("alert");
    expect(alertes.some((a) => a.textContent?.includes("Vos ventes du jour n'ont pas pu être chargées."))).toBe(true);
    expect(screen.queryByRole("group", { name: "Montant de mes ventes" })).toBeNull();
  });

  it("ne lit rien tant que l'état du poste est inconnu", () => {
    definirPoste(ATTENTE);
    render(<ComptoirPharmacie structureId="s1" utilisateurId="u1" droits={droits} />);
    expect(locale.listerVentes).not.toHaveBeenCalled();
    aucuneLectureReseau();
  });

  it("en ligne sans pont, lit l'API comme avant", async () => {
    definirPoste(EN_LIGNE);
    api.listerVentes.mockResolvedValue(reponse(journee(4500, 1)));
    api.getMyStock.mockResolvedValue(reponse(stockInfo([])));
    api.getMyStructure.mockResolvedValue(reponse({ membres: [] }));
    render(<ComptoirPharmacie structureId="s1" utilisateurId="u1" droits={droits} />);
    await screen.findByRole("group", { name: "Montant de mes ventes" });
    expect(api.listerVentes).toHaveBeenCalledWith("s1");
    expect(locale.listerVentes).not.toHaveBeenCalled();
  });

  it("recharge depuis la bonne source quand l'état change", async () => {
    definirPoste(SUR_POSTE_EN_LIGNE);
    api.listerVentes.mockResolvedValue(reponse(journee(4500, 1)));
    api.getMyStock.mockResolvedValue(reponse(stockInfo([])));
    locale.listerVentes.mockResolvedValue(reponse(journee(4500, 1)));
    locale_pharmacie.chargerStockInfo.mockResolvedValue(stockInfo([]));
    const sansStock = { ...droits, peutVoirStock: false, peutVoirEquipe: false };
    const { rerender } = render(<ComptoirPharmacie structureId="s1" utilisateurId="u1" droits={sansStock} />);
    await waitFor(() => expect(api.listerVentes).toHaveBeenCalledTimes(1));
    definirPoste(HORS_LIGNE);
    rerender(<ComptoirPharmacie structureId="s1" utilisateurId="u1" droits={sansStock} />);
    await waitFor(() => expect(locale.listerVentes).toHaveBeenCalledTimes(1));
    definirPoste(SUR_POSTE_EN_LIGNE);
    rerender(<ComptoirPharmacie structureId="s1" utilisateurId="u1" droits={sansStock} />);
    await waitFor(() => expect(api.listerVentes).toHaveBeenCalledTimes(2));
  });
});

describe("AlertesPeremption et MargePeriode hors ligne", () => {
  it("n'affichent rien et ne lisent rien hors ligne", () => {
    const { container } = render(
      <>
        <AlertesPeremption structureId="s1" />
        <MargePeriode structureId="s1" />
      </>,
    );
    expect(container.textContent).toBe("");
    aucuneLectureReseau();
  });

  it("ne lisent rien tant que l'état du poste est inconnu", () => {
    definirPoste(ATTENTE);
    render(
      <>
        <AlertesPeremption structureId="s1" />
        <MargePeriode structureId="s1" />
      </>,
    );
    aucuneLectureReseau();
  });

  it("lisent l'API en ligne sur le poste", async () => {
    definirPoste(SUR_POSTE_EN_LIGNE);
    api.getAlertesPeremption.mockRejectedValue(new ApiError("Accès refusé", 403));
    api.getRapportMarge.mockRejectedValue(new ApiError("Accès refusé", 403));
    render(
      <>
        <AlertesPeremption structureId="s1" />
        <MargePeriode structureId="s1" />
      </>,
    );
    await waitFor(() => expect(api.getAlertesPeremption).toHaveBeenCalledWith("s1"));
    await waitFor(() => expect(api.getRapportMarge).toHaveBeenCalled());
  });
});
