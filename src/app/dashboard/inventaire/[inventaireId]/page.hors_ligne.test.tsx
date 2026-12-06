import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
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

afterEach(cleanup);

describe("Détail d'un inventaire sur le poste hors internet", () => {
  it("lit l'inventaire par la source locale", async () => {
    lireInventaire.mockResolvedValue({
      data: {
        id: "i1",
        createdAt: "2026-10-29T10:05:00.000Z",
        commentaire: null,
        auteurId: "u1",
        lignes: [
          { id: "l1", stockId: "st1", nom: "Augmentin", lotId: "lot1", numeroLot: "A1", dateExpiration: "2028-06-30", lotTechnique: false, quantiteTheorique: 4, quantiteComptee: 6, ecart: 2, sousTolerance: false, anomalieId: null },
        ],
      },
      message: "ok",
      success: true,
    });
    chargerStock.mockResolvedValue([{ id: "st1", uniteMinimale: "COMPRIME" }]);
    render(<DetailInventairePage />);
    await waitFor(() => expect(screen.getByText("Augmentin")).toBeTruthy());
    expect(lireInventaire).toHaveBeenCalledWith("s1", "i1");
  });
});
