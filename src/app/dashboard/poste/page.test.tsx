import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PontDesktop } from "@/lib/caisse/contrat_desktop";
import PostePage from "./page";

const { listerImprimantes, lireReglages, enregistrerReglages, lireInfosPoste, imprimerVente, notFound } = vi.hoisted(() => ({
  listerImprimantes: vi.fn(),
  lireReglages: vi.fn(),
  enregistrerReglages: vi.fn(),
  lireInfosPoste: vi.fn(),
  imprimerVente: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({ notFound }));
const droits = vi.hoisted(() => ({ permissions: ["caisse:utiliser"] as string[] }));
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "u1", structureId: "p1", nom: "Diallo", prenom: "Mariama", role: "PHARMACIEN" },
    profile: { permissions: droits.permissions, structureType: "PHARMACIE" },
    loading: false,
  }),
}));

const IMPRIMANTES = [
  { name: "Ticket 80", displayName: "Imprimante ticket 80", isDefault: false },
  { name: "Bureau", displayName: "Imprimante du bureau", isDefault: true },
];
const VENTE_ID = "44444444-4444-4444-8444-444444444444";

function installerPont() {
  window.medconnecteDesktop = {
    version: "0.1.0",
    etat: vi.fn().mockResolvedValue({ dernierContactLe: "2026-10-22T10:05:00.000Z" }),
    surEtat: vi.fn(() => () => undefined),
    impression: { listerImprimantes, lireReglages, enregistrerReglages, lireInfosPoste, imprimerVente },
  } as unknown as PontDesktop;
}

beforeEach(() => {
  vi.clearAllMocks();
  droits.permissions = ["caisse:utiliser"];
  listerImprimantes.mockResolvedValue({ ok: true, data: IMPRIMANTES, message: "ok" });
  lireReglages.mockResolvedValue({ ok: true, data: { imprimante: null, formatRecu: "58", impressionAutomatique: false }, message: "ok" });
  lireInfosPoste.mockResolvedValue({ ok: true, data: { posteCode: "D3", posteLibelle: "Comptoir principal", derniereVenteId: VENTE_ID }, message: "ok" });
  enregistrerReglages.mockImplementation(async (modif: object) => ({
    ok: true,
    data: { imprimante: null, formatRecu: "58", impressionAutomatique: false, ...modif },
    message: "ok",
  }));
  imprimerVente.mockResolvedValue({ ok: true, data: null, message: "ok" });
});

afterEach(() => {
  cleanup();
  delete window.medconnecteDesktop;
});

describe("Réglages de ce poste", () => {
  it("sans pont (web), la page est introuvable", () => {
    expect(() => render(<PostePage />)).toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });

  it("liste les imprimantes et montre le poste, la version et le dernier échange", async () => {
    installerPont();
    render(<PostePage />);

    expect(await screen.findByRole("heading", { name: "Réglages de ce poste" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("option", { name: "Imprimante ticket 80" })).toBeInTheDocument());
    expect(screen.getByRole("option", { name: "Imprimante du bureau (par défaut du système)" })).toBeInTheDocument();
    expect(screen.getByText("D3")).toBeInTheDocument();
    expect(screen.getByText("Comptoir principal")).toBeInTheDocument();
    expect(screen.getByText("0.1.0")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/22\/10\/2026/)).toBeInTheDocument());
  });

  it("enregistre l'imprimante, le format et la case d'impression automatique", async () => {
    installerPont();
    render(<PostePage />);
    await screen.findByRole("option", { name: "Imprimante ticket 80" });

    fireEvent.change(screen.getByLabelText("Imprimante"), { target: { value: "Ticket 80" } });
    await waitFor(() => expect(enregistrerReglages).toHaveBeenCalledWith({ imprimante: "Ticket 80" }));

    fireEvent.click(screen.getByRole("radio", { name: "Ticket 80 mm" }));
    await waitFor(() => expect(enregistrerReglages).toHaveBeenCalledWith({ formatRecu: "80" }));

    fireEvent.click(screen.getByRole("checkbox", { name: "Imprimer le ticket après chaque vente" }));
    await waitFor(() => expect(enregistrerReglages).toHaveBeenCalledWith({ impressionAutomatique: true }));
  });

  it("imprime un ticket d'essai de la dernière vente locale", async () => {
    installerPont();
    lireReglages.mockResolvedValue({ ok: true, data: { imprimante: "Ticket 80", formatRecu: "80", impressionAutomatique: true }, message: "ok" });
    render(<PostePage />);
    const bouton = await screen.findByRole("button", { name: "Imprimer un ticket d'essai" });
    await waitFor(() => expect(bouton).not.toBeDisabled());

    fireEvent.click(bouton);
    await waitFor(() => expect(imprimerVente).toHaveBeenCalledWith(VENTE_ID));
    expect(await screen.findByText("Le ticket d'essai a été envoyé à l'imprimante.")).toBeInTheDocument();
  });

  it("sans vente locale, le ticket d'essai est désactivé et le dit", async () => {
    installerPont();
    lireReglages.mockResolvedValue({ ok: true, data: { imprimante: "Ticket 80", formatRecu: "80", impressionAutomatique: true }, message: "ok" });
    lireInfosPoste.mockResolvedValue({ ok: true, data: { posteCode: "D3", posteLibelle: "Comptoir", derniereVenteId: null }, message: "ok" });
    render(<PostePage />);

    expect(await screen.findByText("Faites d'abord une vente.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Imprimer un ticket d'essai" })).toBeDisabled();
  });

  it("montre l'échec d'impression du ticket d'essai", async () => {
    installerPont();
    lireReglages.mockResolvedValue({ ok: true, data: { imprimante: "Ticket 80", formatRecu: "80", impressionAutomatique: true }, message: "ok" });
    imprimerVente.mockResolvedValue({ ok: false, status: 502, code: "IMPRESSION_ECHOUEE", message: "Le ticket n'a pas pu être imprimé." });
    render(<PostePage />);
    const bouton = await screen.findByRole("button", { name: "Imprimer un ticket d'essai" });
    await waitFor(() => expect(bouton).not.toBeDisabled());
    fireEvent.click(bouton);

    expect(await screen.findByRole("alert")).toHaveTextContent("Le ticket n'a pas pu être imprimé.");
  });

  it("affiche l'adresse du serveur et annonce des mises à jour à la main", async () => {
    installerPont();
    lireInfosPoste.mockResolvedValue({
      ok: true,
      data: { posteCode: "D3", posteLibelle: "Comptoir", derniereVenteId: null, adresseApi: "http://127.0.0.1:3101", majAutomatique: false },
      message: "ok",
    });
    render(<PostePage />);

    expect(await screen.findByText("http://127.0.0.1:3101")).toBeInTheDocument();
    expect(screen.getByText(/mises à jour se font à la main/)).toBeInTheDocument();
  });

  it("propose d'installer une mise à jour prête, désactivé tant que la règle l'interdit", async () => {
    installerPont();
    const pont = window.medconnecteDesktop as unknown as { etat: ReturnType<typeof vi.fn> };
    pont.etat.mockResolvedValue({ dernierContactLe: null, majPrete: "0.1.1", majInstallable: false });
    render(<PostePage />);

    expect(await screen.findByText("Mise à jour 0.1.1 prête : elle s'installera à la fermeture.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Installer maintenant" })).toBeDisabled();
    expect(screen.getByText("Fermez d'abord la caisse et attendez l'envoi des ventes.")).toBeInTheDocument();
  });

  it("installe maintenant quand la règle l'autorise", async () => {
    installerPont();
    const installer = vi.fn().mockResolvedValue({ ok: true, data: null, message: "ok" });
    const pont = window.medconnecteDesktop as unknown as { etat: ReturnType<typeof vi.fn>; maj: { installer: typeof installer } };
    pont.etat.mockResolvedValue({ dernierContactLe: null, majPrete: "0.1.1", majInstallable: true });
    pont.maj = { installer };
    render(<PostePage />);

    const bouton = await screen.findByRole("button", { name: "Installer maintenant" });
    await waitFor(() => expect(bouton).not.toBeDisabled());
    fireEvent.click(bouton);
    await waitFor(() => expect(installer).toHaveBeenCalled());
  });

  describe("opération bloquée à l'envoi", () => {
    const BLOQUEE = { evenementId: "55555555-5555-4555-8555-555555555555", type: "VENTE", horodatageLocal: "2026-10-22T10:05:00.000Z" };
    const mettreDeCote = vi.fn();

    function installerBloque(operationBloquee: typeof BLOQUEE | null = BLOQUEE) {
      installerPont();
      const pont = window.medconnecteDesktop as unknown as { etat: ReturnType<typeof vi.fn>; poste: { mettreDeCote: typeof mettreDeCote } };
      pont.etat.mockResolvedValue({ dernierContactLe: null, operationBloquee });
      pont.poste = { mettreDeCote };
    }

    beforeEach(() => {
      mettreDeCote.mockReset();
      mettreDeCote.mockResolvedValue({ ok: true, data: null, message: "ok" });
    });

    it("rien à signaler quand aucune opération n'est bloquée", async () => {
      installerBloque(null);
      render(<PostePage />);
      await screen.findByRole("heading", { name: "Réglages de ce poste" });
      expect(screen.queryByText(/ne passe pas/)).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Mettre cette opération de côté" })).not.toBeInTheDocument();
    });

    it("encadré d'alerte quand une opération est bloquée, sans bouton pour un compte qui n'est pas titulaire", async () => {
      installerBloque();
      render(<PostePage />);

      const alerte = await screen.findByText(/Une opération de ce poste ne passe pas \(vente du 22\/10\/2026/);
      expect(alerte).toHaveTextContent("Les envois sont arrêtés.");
      expect(screen.getByText("Prévenez le titulaire de la pharmacie.")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Mettre cette opération de côté" })).not.toBeInTheDocument();
    });

    it("le titulaire voit le bouton, confirme, et l'appel du pont part avec l'identifiant de l'opération", async () => {
      droits.permissions = ["caisse:utiliser", "caisse:superviser"];
      installerBloque();
      render(<PostePage />);

      fireEvent.click(await screen.findByRole("button", { name: "Mettre cette opération de côté" }));
      expect(mettreDeCote).not.toHaveBeenCalled();
      const dialogue = await screen.findByRole("dialog");
      expect(dialogue).toHaveTextContent("Elle restera enregistrée sur ce poste et sera signalée dans les anomalies. Les envois reprendront.");

      fireEvent.click(screen.getByRole("button", { name: "Mettre de côté" }));
      await waitFor(() => expect(mettreDeCote).toHaveBeenCalledWith("p1", BLOQUEE.evenementId));
      expect(screen.queryByText("Prévenez le titulaire de la pharmacie.")).not.toBeInTheDocument();
    });

    it("annuler la confirmation n'appelle pas le pont", async () => {
      droits.permissions = ["caisse:utiliser", "caisse:superviser"];
      installerBloque();
      render(<PostePage />);

      fireEvent.click(await screen.findByRole("button", { name: "Mettre cette opération de côté" }));
      fireEvent.click(await screen.findByRole("button", { name: "Annuler" }));
      expect(mettreDeCote).not.toHaveBeenCalled();
    });

    it("un refus du poste est montré dans la fenêtre de confirmation", async () => {
      droits.permissions = ["caisse:utiliser", "caisse:superviser"];
      mettreDeCote.mockResolvedValue({ ok: false, status: 409, code: "OPERATION_NON_BLOQUEE", message: "Cette opération n'est pas celle qui bloque les envois de ce poste." });
      installerBloque();
      render(<PostePage />);

      fireEvent.click(await screen.findByRole("button", { name: "Mettre cette opération de côté" }));
      fireEvent.click(await screen.findByRole("button", { name: "Mettre de côté" }));
      expect(await screen.findByText("Cette opération n'est pas celle qui bloque les envois de ce poste.")).toBeInTheDocument();
    });
  });
});
