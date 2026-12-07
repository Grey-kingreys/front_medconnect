import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "./page";

vi.mock("@/hooks/useAuth", () => ({ useTerminerConnexion: () => vi.fn() }));
vi.mock("@/components/ComptesDemo", () => ({ default: () => null }));

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("Page de connexion : motif de déconnexion forcée", () => {
  it("explique que l'appareil a été déconnecté, puis efface le motif", () => {
    sessionStorage.setItem("mc_motif_deconnexion", "SESSION_REVOQUEE");
    render(<LoginPage />);

    expect(screen.getByText("Vous avez été déconnecté de cet appareil.")).toBeInTheDocument();
    expect(sessionStorage.getItem("mc_motif_deconnexion")).toBeNull();
  });

  it("explique que le compte est désactivé", () => {
    sessionStorage.setItem("mc_motif_deconnexion", "COMPTE_DESACTIVE");
    render(<LoginPage />);

    expect(screen.getByText("Votre compte a été désactivé. Contactez votre structure.")).toBeInTheDocument();
  });

  it("n'affiche aucun message sans motif", () => {
    render(<LoginPage />);

    expect(screen.queryByText("Vous avez été déconnecté de cet appareil.")).toBeNull();
    expect(screen.queryByText("Votre compte a été désactivé. Contactez votre structure.")).toBeNull();
  });
});

describe("Page de connexion : bandeau hors ligne du poste desktop", () => {
  const MESSAGE = /Pas de connexion internet/;

  // Pont minimal : seuls `etat` et `surEtat` servent à la page de connexion.
  const poserPont = (etat: Record<string, boolean>) => {
    (window as unknown as { medconnecteDesktop?: unknown }).medconnecteDesktop = {
      etat: () => Promise.resolve(etat),
      surEtat: () => () => {},
    };
  };

  afterEach(() => {
    delete (window as unknown as { medconnecteDesktop?: unknown }).medconnecteDesktop;
  });

  // Sans utilisateur connecté, le moteur n'atteint jamais EN_LIGNE (DEMARRAGE ou NON_ENREGISTRE) :
  // le serveur répond pourtant, le bandeau ne doit pas annoncer une coupure.
  it.each([
    ["moteur en démarrage, serveur joignable", { enLigne: false, horsLigne: false, nonEnregistre: false }],
    ["poste non encore rattaché", { enLigne: false, horsLigne: false, nonEnregistre: true }],
  ])("n'affiche pas le bandeau : %s", async (_cas, etat) => {
    poserPont(etat);
    // Laisse la promesse de `etat()` se résoudre et React appliquer l'état.
    await act(async () => {
      render(<LoginPage />);
    });
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it("affiche le bandeau quand le serveur est injoignable", async () => {
    poserPont({ enLigne: false, horsLigne: true, nonEnregistre: false });
    render(<LoginPage />);
    expect(await screen.findByText(MESSAGE)).toBeInTheDocument();
  });
});
