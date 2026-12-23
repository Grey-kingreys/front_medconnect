import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import BadgesConnexion from "./BadgesConnexion";

afterEach(() => {
  cleanup();
  delete (window as unknown as { medconnecteDesktop?: unknown }).medconnecteDesktop;
});

describe("BadgesConnexion", () => {
  it("sur le web : pas de promesse hors ligne", () => {
    render(<BadgesConnexion />);
    expect(screen.getByText(/Sécurisé/)).toBeTruthy();
    expect(screen.getByText(/Gratuit/)).toBeTruthy();
    expect(screen.queryByText(/Hors-ligne/)).toBeNull();
  });

  it("dans la caisse desktop : le hors ligne est annoncé", () => {
    (window as unknown as { medconnecteDesktop?: unknown }).medconnecteDesktop = {};
    render(<BadgesConnexion />);
    expect(screen.getByText(/Hors-ligne/)).toBeTruthy();
  });
});
