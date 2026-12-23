import { useEffect } from "react";
import { lireContexteAcces } from "@/lib/acces";
import type { AuthUser, UserProfile } from "@/lib/api_auth";

export const ATTRIBUT_THEME = "data-theme";
export const THEME_PHARMACIE = "pharmacie";

/**
 * Pose le thème de la charte selon le compte connecté : data-theme="pharmacie" sur <html>
 * (pour que les fenêtres rendues hors de l'arbre le reçoivent) quand la structure est une pharmacie.
 * Même source que le tableau de bord (lireContexteAcces), donc valable hors ligne sur le poste desktop.
 * Retiré au changement de compte, à la déconnexion et au démontage. La classe .dark n'est jamais touchée.
 */
export function useThemeRole(user: AuthUser | null, profile: UserProfile | null): void {
  const pharmacie = user !== null && lireContexteAcces(user, profile).typeStructure === "PHARMACIE";
  useEffect(() => {
    if (!pharmacie) return;
    const racine = document.documentElement;
    racine.setAttribute(ATTRIBUT_THEME, THEME_PHARMACIE);
    return () => racine.removeAttribute(ATTRIBUT_THEME);
  }, [pharmacie]);
}
