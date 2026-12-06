import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api_auth";
import type { PageInventaires } from "@/lib/api_pharmacie";
import InventairesPage from "./page";

const { listerInventaires } = vi.hoisted(() => ({ listerInventaires: vi.fn() }));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "u1", structureId: "p1", email: "u1@exemple.com", nom: "Baldé", prenom: "Djénabou", role: "STRUCTURE_ADMIN" },
    loading: false,
    profile: null,
  }),
}));
vi.mock("@/lib/api_pharmacie", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api_pharmacie")>()),
  listerInventaires,
}));

const page = (surcharge: Partial<PageInventaires> = {}) => ({
  data: {
    inventaires: [
      {
        id: "i1",
        createdAt: "2026-10-29T10:05:00.000Z",
        commentaire: "Comptage de fin de mois",
        auteur: { id: "u1", nom: "Djénabou Baldé" },
        nombreLignes: 12,
        nombreEcarts: 3,
        nombreAnomalies: 1,
      },
      {
        id: "i2",
        createdAt: "2026-10-12T09:00:00.000Z",
        commentaire: null,
        auteur: { id: "u2", nom: "Mamadou Diallo" },
        nombreLignes: 5,
        nombreEcarts: 0,
        nombreAnomalies: 0,
      },
    ],
    page: 1,
    parPage: 20,
    total: 2,
    ...surcharge,
  } as PageInventaires,
  message: "ok",
  success: true,
});

beforeEach(() => {
  vi.clearAllMocks();
  listerInventaires.mockResolvedValue(page());
});

afterEach(cleanup);

describe("Inventaires, liste", () => {
  it("affiche chaque inventaire avec son lien et le bouton de saisie", async () => {
    render(<InventairesPage />);

    expect(await screen.findByText("Comptage de fin de mois")).toBeInTheDocument();
    expect(listerInventaires).toHaveBeenCalledWith("p1", 1);
    expect(screen.getByText("Djénabou Baldé")).toBeInTheDocument();
    expect(screen.getByText("Mamadou Diallo")).toBeInTheDocument();
    const adresses = screen.getAllByRole("link").map((l) => l.getAttribute("href"));
    expect(adresses).toContain("/dashboard/inventaire/i1");
    expect(adresses).toContain("/dashboard/inventaire/i2");
    expect(adresses).toContain("/dashboard/inventaire/nouveau");
    const contenu = document.body.textContent ?? "";
    expect(contenu).not.toContain(String.fromCharCode(0x2014));
    expect(contenu).not.toContain(String.fromCharCode(0x2013));
  });

  it("guide vers le premier inventaire quand la liste est vide", async () => {
    listerInventaires.mockResolvedValue(page({ inventaires: [], total: 0 }));
    render(<InventairesPage />);

    expect(
      await screen.findByText("Aucun inventaire enregistré. Comptez votre stock avec « Nouvel inventaire »."),
    ).toBeInTheDocument();
  });

  it("propose de réessayer après une erreur", async () => {
    listerInventaires.mockRejectedValueOnce(new ApiError("boom", 503));
    render(<InventairesPage />);

    expect(
      await screen.findByText("Les inventaires n'ont pas pu être chargés. Vérifiez votre connexion puis réessayez."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));

    expect(await screen.findByText("Comptage de fin de mois")).toBeInTheDocument();
    expect(listerInventaires).toHaveBeenCalledTimes(2);
  });
});
