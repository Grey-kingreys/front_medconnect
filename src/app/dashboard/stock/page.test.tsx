import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api_auth";
import { exporterStock, getMyStock, listerLotsFiche, updateStockQuantite, type StockMedicament } from "@/lib/api_pharmacie";
import StockPage from "./page";

// Droits du profil simulé : modifiés d'un test à l'autre
const droitsSimules = vi.hoisted(() => ({ permissions: ["stock:read", "stock:write", "reception:write"] as string[] }));
vi.mock("@/hooks/useAuth", () => {
  const user = { id: "p1", role: "PHARMACIEN", structureId: "s1", email: "p@exemple.com", nom: "Bah", prenom: "Ali" };
  return {
    useAuth: () => ({
      user,
      profile: { ...user, isActive: true, structureType: "PHARMACIE", permissions: droitsSimules.permissions },
    }),
  };
});
vi.mock("@/lib/api_pharmacie", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api_pharmacie")>()),
  getMyStock: vi.fn(),
  exporterStock: vi.fn(),
  removeStockItem: vi.fn(),
  updateStockQuantite: vi.fn(),
  listerLotsFiche: vi.fn(),
}));
vi.mock("@/components/modals/ImportStockModal", () => ({
  default: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <div>Fenêtre d&apos;import ouverte</div> : null),
}));
vi.mock("@/components/modals/StockModal", () => ({ default: () => null }));
vi.mock("@/components/modals/DeleteConfirmModal", () => ({ DeleteConfirmModal: () => null }));

const fiche = (id: string, nom: string, quantite: number, extra: Partial<StockMedicament> = {}): StockMedicament => ({
  id,
  medicamentId: `m-${id}`,
  structureId: "s1",
  quantite,
  disponible: quantite > 0,
  prixUnitaire: 1000,
  qualifie: true,
  medicament: { id: `m-${id}`, nom, categorie: "Antalgique", ordonnanceRequise: false, formes: [] },
  ...extra,
});

const doliprane = (quantite: number, extra: Partial<StockMedicament> = {}) =>
  fiche("d1", "Doliprane", quantite, { coefficientBoite: 20, uniteMinimale: "COMPRIME", prixUnitaire: 3500, ...extra });

const reponse = (
  stocks: StockMedicament[],
  alertes: { stockBas?: { id: string; nom: string; quantite: number }[]; rupture?: { id: string; nom: string }[] } = {},
) =>
  ({
    data: { stocks, alertes: { stockBas: alertes.stockBas ?? [], rupture: alertes.rupture ?? [] } },
    message: "ok",
    success: true,
  }) as never;

describe("Page du stock", () => {
  beforeEach(() => {
    droitsSimules.permissions = ["stock:read", "stock:write", "reception:write"];
    vi.mocked(getMyStock).mockResolvedValue(reponse([]));
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/");
  });

  it("ouvre la fenêtre d'import quand l'adresse le demande, puis nettoie l'adresse", async () => {
    window.history.replaceState(null, "", "/dashboard/stock?importer=1");
    render(<StockPage />);
    expect(await screen.findByText("Fenêtre d'import ouverte")).toBeTruthy();
    expect(window.location.search).toBe("");
  });

  it("sans droit de réception ni d'inventaire, n'affiche pas le bouton d'import et n'ouvre rien par l'adresse", async () => {
    droitsSimules.permissions = ["stock:read", "stock:write"];
    window.history.replaceState(null, "", "/dashboard/stock?importer=1");
    render(<StockPage />);
    await waitFor(() => expect(getMyStock).toHaveBeenCalled());
    expect(screen.queryByText("Importer depuis Excel")).toBeNull();
    expect(screen.queryByText("Fenêtre d'import ouverte")).toBeNull();
  });

  it("stock vide : la phrase parle de l'import seulement avec un droit d'import", async () => {
    render(<StockPage />);
    expect(await screen.findByText("Votre stock est vide. Ajoutez un médicament ou importez votre fichier Excel.")).toBeTruthy();
    cleanup();

    droitsSimules.permissions = ["stock:read", "stock:write"];
    render(<StockPage />);
    expect(await screen.findByText("Votre stock est vide. Ajoutez un médicament.")).toBeTruthy();
  });

  it("n'ouvre pas la fenêtre d'import sans cette demande", async () => {
    window.history.replaceState(null, "", "/dashboard/stock");
    render(<StockPage />);
    await waitFor(() => expect(getMyStock).toHaveBeenCalled());
    expect(await screen.findByText("Importer depuis Excel")).toBeTruthy();
    expect(screen.queryByText("Fenêtre d'import ouverte")).toBeNull();
  });

  it("affiche la quantité en boîtes et unités", async () => {
    vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(26)]));
    render(<StockPage />);
    expect(await screen.findByText("1 boîte et 6 comprimés")).toBeTruthy();
  });

  it("Ventoline à 0 avec 1 boîte à régulariser : « 0 boîte » et la mention, sans signe moins", async () => {
    vi.mocked(getMyStock).mockResolvedValue(
      reponse([fiche("v", "Ventoline", 0, { quantiteARegulariser: 1 })], { rupture: [{ id: "v", nom: "Ventoline" }] }),
    );
    render(<StockPage />);
    await screen.findByText("Ventoline");
    const ligne = screen.getByText("Ventoline").closest("tr") as HTMLElement;
    expect(ligne.textContent).toContain("0 boîte");
    expect(ligne.textContent).toContain("1 boîte à régulariser");
    expect(ligne.textContent).not.toMatch(/-\d/);
  });

  it("fiche en plaquettes : le prix s'écrit « la plaquette » et le stock se dit en plaquettes", async () => {
    vi.mocked(getMyStock).mockResolvedValue(
      reponse([
        fiche("pl", "Paracétamol", 26, {
          coefficientBoite: 10,
          uniteMinimale: "PLAQUETTE",
          deconditionnable: true,
          prixUnite: 3000,
        }),
      ]),
    );
    render(<StockPage />);
    expect(await screen.findByText("2 boîtes et 6 plaquettes")).toBeTruthy();
    const ligne = screen.getByText("Paracétamol").closest("tr") as HTMLElement;
    expect(ligne.textContent).toMatch(/3\s000\sGNF la plaquette/);
  });

  it("fiche à coefficient 20 : la part à régulariser se dit en boîtes et unités", async () => {
    vi.mocked(getMyStock).mockResolvedValue(
      reponse([doliprane(0, { quantiteARegulariser: 43 })], { rupture: [{ id: "d1", nom: "Doliprane" }] }),
    );
    render(<StockPage />);
    expect(await screen.findByText("2 boîtes et 3 comprimés à régulariser")).toBeTruthy();
  });

  it("n'affiche aucune mention sans part à régulariser", async () => {
    vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(26)]));
    render(<StockPage />);
    await screen.findByText("1 boîte et 6 comprimés");
    expect(document.body.textContent).not.toContain("à régulariser");
  });

  it("lit les statuts des alertes du serveur", async () => {
    vi.mocked(getMyStock).mockResolvedValue(
      reponse([fiche("a", "Amlor", 500), fiche("v", "Ventoline", -1), fiche("o", "Oméprazole", 500)], {
        stockBas: [{ id: "a", nom: "Amlor", quantite: 500 }],
        rupture: [{ id: "v", nom: "Ventoline" }],
      }),
    );
    render(<StockPage />);
    await screen.findByText("Amlor");
    const ligne = (nom: string) => screen.getByText(nom).closest("tr") as HTMLElement;
    expect(ligne("Amlor").textContent).toContain("Stock bas");
    expect(ligne("Ventoline").textContent).toContain("Rupture");
    expect(ligne("Oméprazole").textContent).toContain("OK");
  });

  it("filtre les médicaments à qualifier", async () => {
    vi.mocked(getMyStock).mockResolvedValue(
      reponse([fiche("s", "Spasfon", 60, { qualifie: false }), fiche("p", "Paracétamol", 10)]),
    );
    render(<StockPage />);
    await screen.findByText("Paracétamol");
    fireEvent.click(screen.getByRole("button", { name: "À qualifier (1)" }));
    expect(screen.getByText("Spasfon")).toBeTruthy();
    expect(screen.queryByText("Paracétamol")).toBeNull();
    expect(screen.getByText(/Confirmez le nombre d'unités par boîte/)).toBeTruthy();
  });

  it("calcule la valeur du stock au prix de la boîte divisé par le nombre d'unités", async () => {
    vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40)]));
    render(<StockPage />);
    expect(await screen.findByText(/^7\s000\sGNF$/)).toBeTruthy();
  });

  it("enregistre une correction avec motif puis recharge le stock", async () => {
    vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40)]));
    vi.mocked(updateStockQuantite).mockResolvedValue({ data: {}, message: "Quantité corrigée.", success: true } as never);
    render(<StockPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Corriger la quantité de Doliprane" }));

    expect(screen.getByRole("radio", { name: "Retirer du stock" })).toBeChecked();
    fireEvent.change(screen.getByLabelText("Quantité"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Motif de la correction"), { target: { value: "Boîte abîmée retrouvée" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer la correction" }));

    await waitFor(() =>
      expect(updateStockQuantite).toHaveBeenCalledWith("s1", "d1", { id: expect.any(String), variation: -20, motif: "Boîte abîmée retrouvée" }),
    );
    await waitFor(() => expect(getMyStock).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Quantité corrigée.")).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("exige le lot concerné quand la fiche compte plusieurs lots", async () => {
    const lots = [
      { id: "l1", numeroLot: "A1", dateExpiration: "2027-06-01T00:00:00.000Z", quantite: 20, lotTechnique: false },
      { id: "l2", numeroLot: "B2", dateExpiration: "2027-09-01T00:00:00.000Z", quantite: 20, lotTechnique: false },
    ];
    vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40, { lots })]));
    vi.mocked(updateStockQuantite).mockResolvedValue({ data: {}, message: "Quantité corrigée.", success: true } as never);
    render(<StockPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Corriger la quantité de Doliprane" }));

    fireEvent.change(screen.getByLabelText("Quantité"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Motif de la correction"), { target: { value: "Erreur de comptage" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer la correction" }));

    expect(
      await screen.findByText("Indiquez une quantité, le lot concerné et un motif de 3 caractères au moins."),
    ).toBeTruthy();
    expect(updateStockQuantite).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("radio", { name: /Lot B2/ }));
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer la correction" }));

    await waitFor(() =>
      expect(updateStockQuantite).toHaveBeenCalledWith("s1", "d1", {
        id: expect.any(String),
        variation: -20,
        lotId: "l2",
        motif: "Erreur de comptage",
      }),
    );
  });

  it("ouvre la sortie de stock d'une fiche à quantité positive et la cache sinon", async () => {
    vi.mocked(listerLotsFiche).mockResolvedValue({ data: [], message: "ok", success: true } as never);
    vi.mocked(getMyStock).mockResolvedValue(
      reponse([doliprane(40), fiche("n", "Nulle", 0), fiche("g", "Négative", -3)]),
    );
    render(<StockPage />);
    await screen.findByText("Nulle");

    expect(screen.queryByRole("button", { name: "Sortir Nulle du stock" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Sortir Négative du stock" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Sortir Doliprane du stock" }));
    expect(await screen.findByRole("dialog", { name: "Sortir Doliprane du stock" })).toBeTruthy();
    expect(await screen.findByText("Aucun lot en stock pour ce médicament.")).toBeTruthy();
    expect(listerLotsFiche).toHaveBeenCalledWith("s1", "d1");
  });

  describe("colonne Péremption", () => {
    beforeEach(() => {
      // Seule la date est figée : les minuteurs de l'écran et des attentes restent réels.
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-11-03T10:00:00.000Z"));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const lot = (id: string, dateExpiration: string | null, quantite = 20) => ({
      id,
      numeroLot: id.toUpperCase(),
      dateExpiration,
      quantite,
      lotTechnique: false,
    });
    const ligne = (nom: string) => screen.getByText(nom).closest("tr") as HTMLElement;

    it("affiche la date de péremption en JJ/MM/AAAA", async () => {
      vi.mocked(getMyStock).mockResolvedValue(
        reponse([doliprane(40, { dateExpiration: "2027-06-30T00:00:00.000Z", lots: [lot("l1", "2027-06-30T00:00:00.000Z", 40)] })]),
      );
      render(<StockPage />);
      await screen.findByText("Doliprane");
      expect(screen.getByRole("columnheader", { name: "Péremption" })).toBeTruthy();
      expect(ligne("Doliprane").textContent).toContain("30/06/2027");
      expect(ligne("Doliprane").textContent).not.toContain("Périmé");
      expect(ligne("Doliprane").textContent).not.toContain("autre");
    });

    it("affiche « Sans date » quand la fiche n'a aucune date", async () => {
      vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40, { dateExpiration: undefined })]));
      render(<StockPage />);
      await screen.findByText("Doliprane");
      expect(ligne("Doliprane").textContent).toContain("Sans date");
    });

    it("marque « Périmé » une date passée, en rose", async () => {
      vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40, { dateExpiration: "2026-11-02T00:00:00.000Z" })]));
      render(<StockPage />);
      await screen.findByText("Doliprane");
      expect(ligne("Doliprane").textContent).toContain("02/11/2026");
      expect(ligne("Doliprane").textContent).toContain("Périmé");
      expect(screen.getByText(/02\/11\/2026/).className).toContain("text-danger");
    });

    it("pastille « Périmé » quand toutes les boîtes sont périmées", async () => {
      vi.mocked(getMyStock).mockResolvedValue(
        reponse([doliprane(12, { quantiteVendable: 0, dateExpiration: "2026-11-02T00:00:00.000Z" })]),
      );
      render(<StockPage />);
      await screen.findByText("Doliprane");
      const pastille = within(ligne("Doliprane")).getByText("Périmé", { selector: "span.bg-danger-soft" });
      expect(pastille.className).toContain("text-danger");
    });

    it("pas de pastille quand une partie des lots reste vendable", async () => {
      vi.mocked(getMyStock).mockResolvedValue(
        reponse([doliprane(12, { quantiteVendable: 5, dateExpiration: "2026-11-02T00:00:00.000Z" })]),
      );
      render(<StockPage />);
      await screen.findByText("Doliprane");
      expect(ligne("Doliprane").querySelector("span.bg-danger-soft")).toBeNull();
    });

    it("ne marque pas périmée une date du jour même", async () => {
      vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40, { dateExpiration: "2026-11-03T00:00:00.000Z" })]));
      render(<StockPage />);
      await screen.findByText("Doliprane");
      expect(ligne("Doliprane").textContent).toContain("03/11/2026");
      expect(ligne("Doliprane").textContent).not.toContain("Périmé");
    });

    it("indique les autres lots en stock, sans compter les lots vides", async () => {
      vi.mocked(getMyStock).mockResolvedValue(
        reponse([
          doliprane(60, {
            dateExpiration: "2027-01-31T00:00:00.000Z",
            lots: [lot("l1", "2027-01-31T00:00:00.000Z"), lot("l2", "2027-05-31T00:00:00.000Z"), lot("l3", null), lot("l4", "2026-01-31T00:00:00.000Z", 0)],
          }),
          fiche("a", "Amlor", 20, { dateExpiration: "2027-02-28T00:00:00.000Z", lots: [lot("m1", "2027-02-28T00:00:00.000Z"), lot("m2", "2027-03-31T00:00:00.000Z")] }),
        ]),
      );
      render(<StockPage />);
      await screen.findByText("Doliprane");
      expect(ligne("Doliprane").textContent).toContain("+2 autres lots");
      expect(ligne("Amlor").textContent).toContain("+1 autre lot");
      expect(ligne("Amlor").textContent).not.toContain("autres lots");
    });
  });

  it("propose de réessayer quand le chargement échoue", async () => {
    vi.mocked(getMyStock)
      .mockRejectedValueOnce(new ApiError("", 0))
      .mockResolvedValueOnce(reponse([doliprane(40)]));
    render(<StockPage />);

    expect(
      await screen.findByText("Le stock n'a pas pu être chargé. Vérifiez votre connexion puis réessayez."),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));

    expect(await screen.findByText("Doliprane")).toBeTruthy();
    expect(getMyStock).toHaveBeenCalledTimes(2);
  });

  describe("Export du stock", () => {
    beforeEach(() => {
      vi.mocked(exporterStock).mockResolvedValue({ blob: new Blob(["x"]), filename: "stock-demo-2027-01-01.xlsx" });
      URL.createObjectURL = vi.fn(() => "blob:test");
      URL.revokeObjectURL = vi.fn();
    });

    it("sans filtre, exporte tout le stock directement et déclenche le téléchargement", async () => {
      vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40)]));
      const clic = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
      render(<StockPage />);
      fireEvent.click(await screen.findByText("Exporter le stock"));
      await waitFor(() => expect(exporterStock).toHaveBeenCalledWith("s1", {}));
      await waitFor(() => expect(clic).toHaveBeenCalled());
      clic.mockRestore();
    });

    it("avec un filtre actif, propose tout le stock ou l'affichage actuel et transmet le filtre et la recherche", async () => {
      vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40)]));
      const clic = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
      render(<StockPage />);
      fireEvent.click(await screen.findByRole("button", { name: "Rupture" }));
      fireEvent.change(screen.getByPlaceholderText("Rechercher un médicament..."), { target: { value: "doli" } });
      fireEvent.click(screen.getByText("Exporter le stock"));
      expect(exporterStock).not.toHaveBeenCalled();
      expect(screen.getByText("Tout le stock")).toBeTruthy();
      fireEvent.click(screen.getByText("Seulement l'affichage actuel"));
      await waitFor(() => expect(exporterStock).toHaveBeenCalledWith("s1", { filtre: "rupture", q: "doli" }));
      clic.mockRestore();
    });

    it("ignore les espaces autour de la recherche : l'affichage et l'export correspondent", async () => {
      vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40)]));
      const clic = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
      render(<StockPage />);
      fireEvent.change(await screen.findByPlaceholderText("Rechercher un médicament..."), { target: { value: "  doli  " } });
      expect(screen.getByText("Doliprane")).toBeTruthy();
      fireEvent.click(screen.getByText("Exporter le stock"));
      fireEvent.click(screen.getByText("Seulement l'affichage actuel"));
      await waitFor(() => expect(exporterStock).toHaveBeenCalledWith("s1", { filtre: "tous", q: "doli" }));
      clic.mockRestore();
    });

    it("ferme le menu sur Échap en rendant le focus au bouton, et sur un clic extérieur", async () => {
      vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40)]));
      render(<StockPage />);
      fireEvent.click(await screen.findByRole("button", { name: "Rupture" }));
      const bouton = screen.getByText("Exporter le stock").closest("button") as HTMLButtonElement;
      fireEvent.click(bouton);
      expect(screen.getByRole("menu")).toBeTruthy();
      fireEvent.keyDown(document, { key: "Escape" });
      expect(screen.queryByRole("menu")).toBeNull();
      expect(document.activeElement).toBe(bouton);
      fireEvent.click(bouton);
      expect(screen.getByRole("menu")).toBeTruthy();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole("menu")).toBeNull();
    });

    it("affiche un message humain en cas d'échec, sans alert()", async () => {
      vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40)]));
      vi.mocked(exporterStock).mockRejectedValue(new ApiError("Erreur interne", 500));
      render(<StockPage />);
      fireEvent.click(await screen.findByText("Exporter le stock"));
      expect((await screen.findByRole("alert")).textContent).toContain("Erreur interne");
    });

    it("hors ligne, affiche « Cette action demande une connexion. »", async () => {
      vi.mocked(getMyStock).mockResolvedValue(reponse([doliprane(40)]));
      vi.mocked(exporterStock).mockRejectedValue(new ApiError("Vous semblez hors connexion.", 0));
      render(<StockPage />);
      fireEvent.click(await screen.findByText("Exporter le stock"));
      expect((await screen.findByRole("alert")).textContent).toBe("Cette action demande une connexion.");
    });
  });
});
