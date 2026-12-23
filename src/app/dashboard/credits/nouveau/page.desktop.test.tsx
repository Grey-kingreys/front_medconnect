import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api_auth";
import type { StockMedicament } from "@/lib/api_pharmacie";
import NouveauCreditPage from "./page";
import { corpsCredit } from "./corps_credit";
import { PANIER_VIDE } from "../../vente/panier";

const { listerCredits, creerVente, creerVenteLocale, chargerStock, push } = vi.hoisted(() => ({
  listerCredits: vi.fn(),
  creerVente: vi.fn(),
  creerVenteLocale: vi.fn(),
  chargerStock: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "u1", structureId: "p1", email: "u1@exemple.com", nom: "Diallo", prenom: "Mariama", role: "PHARMACIEN" },
    loading: false,
    profile: {
      id: "u1",
      email: "u1@exemple.com",
      nom: "Diallo",
      prenom: "Mariama",
      role: "PHARMACIEN",
      isActive: true,
      permissions: ["credit:read", "credit:write", "vente:write", "caisse:utiliser"],
      structureType: "PHARMACIE",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  }),
}));
vi.mock("@/lib/api_credit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api_credit")>()),
  listerCredits,
}));
vi.mock("@/lib/api_ventes", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api_ventes")>()),
  creerVente,
}));
// Poste desktop : la source caisse écrit dans la base locale du poste.
vi.mock("@/lib/caisse/source_active", () => ({ sourceCaisse: () => ({ chargerStock, creerVente: creerVenteLocale }) }));

const stock = (id: string, nom: string): StockMedicament => ({
  id,
  medicamentId: `m-${id}`,
  medicament: { id: `m-${id}`, nom, categorie: "Divers", ordonnanceRequise: false, formes: [] },
  structureId: "p1",
  quantite: 10,
  prixUnitaire: 1500,
  disponible: true,
});

describe("nouveau crédit sur le poste desktop", () => {
  beforeEach(() => {
    [listerCredits, creerVente, creerVenteLocale, chargerStock, push].forEach((m) => m.mockReset());
    chargerStock.mockResolvedValue([stock("s1", "Paracétamol")]);
    listerCredits.mockResolvedValue({
      data: { clients: [], total: 0, page: 1, parPage: 10, totalPages: 0, resteTotal: 0 },
    });
  });
  afterEach(cleanup);

  it("enregistre le crédit dans la base du poste, puis ouvre la fiche du client créé", async () => {
    creerVenteLocale.mockResolvedValue({ clientCreditId: "local-1" });
    render(<NouveauCreditPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Paracétamol" }));
    fireEvent.click(screen.getByRole("button", { name: /Nouveau client/ }));
    fireEvent.change(screen.getByLabelText(/Nom/), { target: { value: "Fatou Camara" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer le crédit" }));
    await waitFor(() => expect(creerVenteLocale).toHaveBeenCalledTimes(1));
    expect(creerVente).not.toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/credits/local-1"));
  });
});
