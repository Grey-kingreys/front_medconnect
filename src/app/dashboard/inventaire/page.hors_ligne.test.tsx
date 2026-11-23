import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import InventairesPage from "./page";

const { listerInventaires } = vi.hoisted(() => ({ listerInventaires: vi.fn() }));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "u1", structureId: "s1", email: "u1@exemple.com", nom: "Baldé", prenom: "Djénabou", role: "STRUCTURE_ADMIN" },
    loading: false,
    profile: null,
  }),
}));
vi.mock("@/lib/caisse/source_pharmacie_active", () => ({
  sourcePharmacie: () => ({ enLigneSeulement: false, listerInventaires }),
}));

afterEach(cleanup);

describe("Liste des inventaires sur le poste hors internet", () => {
  it("passe par la source du poste", async () => {
    listerInventaires.mockResolvedValue({
      data: {
        inventaires: [
          { id: "i1", createdAt: "2026-10-29T10:05:00.000Z", commentaire: null, auteur: { id: "u1", nom: "Aissatou Camara" }, nombreLignes: 2, nombreEcarts: 1, nombreAnomalies: 0 },
        ],
        page: 1,
        parPage: 20,
        total: 1,
      },
      message: "ok",
      success: true,
    });
    render(<InventairesPage />);
    await waitFor(() => expect(screen.getByText("Aissatou Camara")).toBeTruthy());
    expect(listerInventaires).toHaveBeenCalledWith("s1", 1);
  });
});
