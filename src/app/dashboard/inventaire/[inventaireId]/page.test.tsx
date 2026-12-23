import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api_auth";
import type { Inventaire } from "@/lib/api_pharmacie";
import DetailInventairePage from "./page";

const { lireInventaire, chargerStock } = vi.hoisted(() => ({ lireInventaire: vi.fn(), chargerStock: vi.fn() }));

vi.mock("next/navigation", () => ({ useParams: () => ({ inventaireId: "i1" }) }));
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "u1", structureId: "s1", email: "u1@exemple.com", nom: "Baldé", prenom: "Djénabou", role: "STRUCTURE_ADMIN" },
    loading: false,
    profile: null,
  }),
}));
vi.mock("@/lib/caisse/source_pharmacie_active", () => ({
  sourcePharmacie: () => ({ enLigneSeulement: false, lireInventaire, chargerStock }),
}));

const inventaire: Inventaire = {
  id: "i1",
  createdAt: "2026-10-29T10:05:00.000Z",
  commentaire: "Comptage de fin de mois",
  auteurId: "u1",
  auteur: { id: "u1", nom: "Djénabou Baldé" },
  lignes: [
    { id: "l1", stockId: "st1", nom: "Augmentin", lotId: "lot1", numeroLot: "A1", dateExpiration: "2028-06-30", lotTechnique: false, quantiteTheorique: 40, quantiteComptee: 35, ecart: -5, sousTolerance: false, anomalieId: "an1" },
    { id: "l2", stockId: "st2", nom: "Doliprane", lotId: "lot2", numeroLot: null, dateExpiration: null, lotTechnique: false, quantiteTheorique: 10, quantiteComptee: 10, ecart: 0, sousTolerance: true, anomalieId: null },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  lireInventaire.mockResolvedValue({ data: inventaire, message: "ok", success: true });
  chargerStock.mockResolvedValue([{ id: "st1", uniteMinimale: "COMPRIME" }]);
});

afterEach(cleanup);

describe("Détail d'un inventaire", () => {
  it("affiche les lignes avec théorique, compté et écart, sans coût d'achat", async () => {
    render(<DetailInventairePage />);

    expect(await screen.findByText("Augmentin")).toBeInTheDocument();
    expect(lireInventaire).toHaveBeenCalledWith("s1", "i1");
    expect(screen.getByText("Doliprane")).toBeInTheDocument();
    expect(screen.getByText("Commentaire : Comptage de fin de mois")).toBeInTheDocument();
    expect(screen.getByText("Fait par : Djénabou Baldé")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("-5 comprimés")).toBeInTheDocument());
    expect(screen.getByText("40 comprimés")).toBeInTheDocument();
    expect(screen.getByText("Aucun écart")).toBeInTheDocument();
    expect(screen.getByText("2 lignes, 1 écart à signaler")).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/co[uû]t/i);
    expect(screen.getAllByRole("link").map((l) => l.getAttribute("href"))).toContain("/dashboard/inventaire");
  });

  it("indique un inventaire introuvable", async () => {
    lireInventaire.mockRejectedValueOnce(new ApiError("absent", 404));
    render(<DetailInventairePage />);

    expect(await screen.findByText("Cet inventaire est introuvable.")).toBeInTheDocument();
  });

  it("propose de réessayer après une erreur", async () => {
    lireInventaire.mockRejectedValueOnce(new ApiError("boom", 503));
    render(<DetailInventairePage />);

    fireEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
    expect(await screen.findByText("Augmentin")).toBeInTheDocument();
  });
});
