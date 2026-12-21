import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser, UserProfile } from "@/lib/api_auth";
import DashboardPage from "./page";

const MENTION = "Hors connexion : ces chiffres sont ceux de ce poste.";

const { etat, api, locale, locale_pharmacie } = vi.hoisted(() => ({
  etat: {
    utilisateur: null as AuthUser | null,
    profil: null as UserProfile | null,
    poste: { pont: null, etat: null } as unknown,
  },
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

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: etat.utilisateur, profile: etat.profil }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/lib/caisse/etat_poste", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/caisse/etat_poste")>()),
  useEtatPoste: () => etat.poste,
}));
vi.mock("@/lib/caisse/source_active", () => ({ sourceCaisse: () => locale }));
vi.mock("@/lib/caisse/source_pharmacie_active", () => ({ sourcePharmacie: () => locale_pharmacie }));
vi.mock("@/lib/api_ventes", () => ({ listerVentes: api.listerVentes }));
vi.mock("@/lib/api_pharmacie", () => ({ getMyStock: api.getMyStock }));
vi.mock("@/lib/api_structure", () => ({ getMyStructure: api.getMyStructure, getAllStructures: vi.fn() }));
vi.mock("@/lib/api_pilotage", () => ({
  listerAnomalies: api.listerAnomalies,
  getAlertesPeremption: api.getAlertesPeremption,
  getRapportMarge: api.getRapportMarge,
}));
vi.mock("@/lib/api_carnet", () => ({ getConsultations: vi.fn(), getRendezVous: vi.fn() }));
vi.mock("@/lib/api_patients", () => ({ getMyPatients: vi.fn() }));

const reponse = (data: unknown) => ({ data, message: "ok", success: true }) as never;
const HORS_LIGNE = { pont: {}, etat: { horsLigne: true } };
const EN_LIGNE_SUR_POSTE = { pont: {}, etat: { horsLigne: false } };

const journeeVide = () =>
  reponse({ date: "2026-12-07", totalJour: 0, nombre: 0, page: 1, parPage: 50, totalPages: 1, ventes: [] });
const journeeAvecVente = () =>
  reponse({
    date: "2026-12-07",
    totalJour: 8000,
    nombre: 1,
    page: 1,
    parPage: 50,
    totalPages: 1,
    ventes: [
      {
        id: "1",
        numero: "V-1",
        createdAt: "2026-12-07T09:00:00.000Z",
        statut: "VALIDEE",
        total: 8000,
        nombreArticles: 1,
        vendeur: { id: "a9", nom: "Bah" },
        clientNom: null,
        typePiece: "VENTE",
        numeroTicket: 1,
        jourMetier: "2026-12-07",
        venteOrigine: null,
        annulation: null,
      },
    ],
  });
const stockVide = () => ({ stocks: [], alertes: { stockBas: [], rupture: [] } });
const stockAvecUneLigne = () => ({
  stocks: [
    {
      id: "a",
      medicamentId: "ma",
      structureId: "s9",
      quantite: 12,
      prixUnitaire: 1000,
      disponible: true,
      medicament: { id: "ma", nom: "Doliprane", categorie: "Antalgique", ordonnanceRequise: false, formes: [] },
    },
  ],
  alertes: { stockBas: [], rupture: [] },
});

const compte = (role: string, id: string, permissions: string[]) => {
  etat.utilisateur = { id, email: `${id}@exemple.com`, nom: "Bah", prenom: "Ali", role, structureId: "s9" } as AuthUser;
  etat.profil = {
    id,
    email: `${id}@exemple.com`,
    nom: "Bah",
    prenom: "Ali",
    role,
    isActive: true,
    permissions,
    structureType: "PHARMACIE",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  } as UserProfile;
};

const ADMIN = [
  "membre:manage", "membre:read", "role:manage", "stock:read", "stock:write", "structure:read", "structure:write",
  "vente:annuler", "vente:read", "vente:write", "marge:read", "reception:write", "anomalie:gerer",
];
const PHARMACIEN = [
  "catalogue:write", "chat:structure", "membre:read", "stock:read", "stock:write", "structure:read", "vente:read", "vente:write",
  "reception:write",
];

const aucuneLectureReseau = () => {
  for (const [nom, f] of Object.entries(api)) expect(f, nom).not.toHaveBeenCalled();
};

const hrefsDeLaPage = () => screen.queryAllByRole("link").map((l) => l.getAttribute("href") ?? "");

beforeEach(() => {
  vi.resetAllMocks();
  etat.poste = HORS_LIGNE;
  locale.listerVentes.mockResolvedValue(journeeAvecVente());
  locale_pharmacie.chargerStockInfo.mockResolvedValue(stockAvecUneLigne());
  locale_pharmacie.listerAnomalies.mockResolvedValue(
    reponse({ anomalies: [], page: 1, parPage: 20, total: 0, ouvertes: 0 }),
  );
});
afterEach(() => {
  cleanup();
});

describe("tableau de bord hors ligne", () => {
  it("vue pilotage : lit le poste, mention une seule fois, rien de ce qui manque au poste", async () => {
    compte("STRUCTURE_ADMIN", "a9", ADMIN);
    render(<DashboardPage />);
    expect(await screen.findByText("Pilotage de la pharmacie")).toBeTruthy();
    await screen.findByRole("group", { name: "Encaissé aujourd'hui" });
    expect(screen.getAllByText(MENTION)).toHaveLength(1);
    expect(locale.listerVentes).toHaveBeenCalled();
    expect(locale_pharmacie.listerAnomalies).toHaveBeenCalled();
    expect(locale_pharmacie.chargerStockInfo).toHaveBeenCalled();
    aucuneLectureReseau();
    expect(screen.queryByRole("group", { name: "Membres actifs" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Marge" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Péremptions à surveiller" })).toBeNull();
    expect(screen.queryByText(/Pour annuler une vente/)).toBeNull();
    const hrefs = hrefsDeLaPage();
    expect(hrefs).not.toContain("/dashboard/membres");
    expect(hrefs).not.toContain("/dashboard/structure");
    expect(hrefs).toContain("/dashboard/ventes");
    expect(hrefs).toContain("/dashboard/anomalies");
  });

  it("vue comptoir : lit le poste, mention une seule fois, aucun lien vers une page refusée", async () => {
    compte("PHARMACIEN", "p9", PHARMACIEN);
    render(<DashboardPage />);
    expect(await screen.findByText("Au comptoir")).toBeTruthy();
    await screen.findByRole("group", { name: "Médicaments disponibles" });
    expect(screen.getAllByText(MENTION)).toHaveLength(1);
    aucuneLectureReseau();
    for (const href of hrefsDeLaPage().filter((h) => h.startsWith("/dashboard"))) {
      const chemin = href.split("?")[0];
      expect(["/dashboard/vente", "/dashboard/ventes", "/dashboard/stock", "/dashboard/profil", "/dashboard/anomalies"]).toContain(chemin);
    }
    expect(screen.queryByRole("link", { name: "Ordonnances reçues" })).toBeNull();
    const acces = screen.getByText("Autres accès").parentElement as HTMLElement;
    expect(within(acces).getByText("Mon Stock")).toBeTruthy();
    expect(within(acces).queryByText("Messagerie")).toBeNull();
    expect(within(acces).queryByText("Ma pharmacie")).toBeNull();
  });

  it("ne lit rien tant que l'état du poste est inconnu", () => {
    etat.poste = { pont: {}, etat: null };
    compte("PHARMACIEN", "p9", PHARMACIEN);
    render(<DashboardPage />);
    expect(locale.listerVentes).not.toHaveBeenCalled();
    expect(locale_pharmacie.chargerStockInfo).not.toHaveBeenCalled();
    aucuneLectureReseau();
    expect(screen.queryByText(MENTION)).toBeNull();
  });

  it("en ligne sur le poste : API comme avant, aucune mention", async () => {
    etat.poste = EN_LIGNE_SUR_POSTE;
    compte("STRUCTURE_ADMIN", "a9", ADMIN);
    api.listerVentes.mockResolvedValue(journeeVide());
    api.listerAnomalies.mockResolvedValue(reponse({ anomalies: [], page: 1, parPage: 20, total: 0, ouvertes: 0 }));
    api.getMyStructure.mockResolvedValue(reponse({ membres: [{ isActive: true }] }));
    api.getMyStock.mockResolvedValue(reponse(stockVide()));
    api.getAlertesPeremption.mockReturnValue(new Promise(() => {}));
    api.getRapportMarge.mockReturnValue(new Promise(() => {}));
    render(<DashboardPage />);
    expect(await screen.findByRole("heading", { name: "Marge" })).toBeTruthy();
    await waitFor(() => expect(api.getMyStructure).toHaveBeenCalled());
    expect(screen.queryByText(MENTION)).toBeNull();
    expect(screen.getByRole("link", { name: "Équipe" })).toBeTruthy();
    expect(locale.listerVentes).not.toHaveBeenCalled();
  });

  it("passe de hors ligne à en ligne : mention retirée et API relue", async () => {
    compte("PHARMACIEN", "p9", PHARMACIEN);
    const { rerender } = render(<DashboardPage />);
    await screen.findByRole("group", { name: "Médicaments disponibles" });
    expect(screen.getAllByText(MENTION)).toHaveLength(1);
    etat.poste = EN_LIGNE_SUR_POSTE;
    api.listerVentes.mockResolvedValue(journeeVide());
    api.getMyStock.mockResolvedValue(reponse(stockAvecUneLigne()));
    api.getMyStructure.mockResolvedValue(reponse({ membres: [] }));
    rerender(<DashboardPage />);
    await waitFor(() => expect(api.getMyStock).toHaveBeenCalled());
    expect(screen.queryByText(MENTION)).toBeNull();
    expect(api.listerVentes).toHaveBeenCalled();
  });
});
