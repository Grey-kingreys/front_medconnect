import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { AuthUser, UserProfile } from "@/lib/api_auth";
import { useThemeRole } from "./useThemeRole";

const racine = () => document.documentElement;
const utilisateur = (role: string): AuthUser => ({ id: "u", email: "a@b.c", nom: "N", prenom: "P", role });
const profil = (structureType: string): UserProfile =>
  ({ id: "u", email: "a@b.c", nom: "N", prenom: "P", role: "X", isActive: true, permissions: [], structureType }) as unknown as UserProfile;

afterEach(() => {
  cleanup();
  racine().removeAttribute("data-theme");
  racine().classList.remove("dark");
});

describe("useThemeRole", () => {
  it("pose data-theme=pharmacie pour une structure pharmacie", () => {
    renderHook(() => useThemeRole(utilisateur("PHARMACIEN"), profil("PHARMACIE")));
    expect(racine().getAttribute("data-theme")).toBe("pharmacie");
  });

  it("pose le thème hors ligne (profil absent) pour un pharmacien", () => {
    renderHook(() => useThemeRole(utilisateur("PHARMACIEN"), null));
    expect(racine().getAttribute("data-theme")).toBe("pharmacie");
  });

  it("ne pose rien pour un hôpital ni pour un patient", () => {
    renderHook(() => useThemeRole(utilisateur("MEDECIN"), profil("HOPITAL")));
    expect(racine().hasAttribute("data-theme")).toBe(false);
    renderHook(() => useThemeRole(utilisateur("PATIENT"), null));
    expect(racine().hasAttribute("data-theme")).toBe(false);
  });

  it("retire l'attribut à la déconnexion et au changement de compte", () => {
    const { rerender } = renderHook(({ u, p }) => useThemeRole(u, p), {
      initialProps: { u: utilisateur("PHARMACIEN") as AuthUser | null, p: profil("PHARMACIE") as UserProfile | null },
    });
    expect(racine().getAttribute("data-theme")).toBe("pharmacie");
    rerender({ u: utilisateur("MEDECIN"), p: profil("HOPITAL") });
    expect(racine().hasAttribute("data-theme")).toBe(false);
    rerender({ u: utilisateur("PHARMACIEN"), p: profil("PHARMACIE") });
    rerender({ u: null, p: null });
    expect(racine().hasAttribute("data-theme")).toBe(false);
  });

  it("retire l'attribut en quittant le tableau de bord", () => {
    const { unmount } = renderHook(() => useThemeRole(utilisateur("PHARMACIEN"), profil("PHARMACIE")));
    unmount();
    expect(racine().hasAttribute("data-theme")).toBe(false);
  });

  it("conserve la classe dark", () => {
    racine().classList.add("dark");
    const { unmount } = renderHook(() => useThemeRole(utilisateur("PHARMACIEN"), profil("PHARMACIE")));
    expect(racine().classList.contains("dark")).toBe(true);
    unmount();
    expect(racine().classList.contains("dark")).toBe(true);
  });
});
