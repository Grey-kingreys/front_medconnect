/** Pages qui fonctionnent sans réseau sur le poste desktop (D744) ; les autres demandent une connexion. */
const ROUTES_HORS_LIGNE = [
  "/dashboard/vente",
  "/dashboard/caisse",
  "/dashboard/ventes",
  "/dashboard/stock",
  "/dashboard/anomalies",
  "/dashboard/receptions",
  "/dashboard/inventaire",
  "/dashboard/credits",
  "/dashboard/poste",
  "/dashboard/profil",
] as const;

/** Vrai si la page se lit hors ligne : la route elle-même ou une sous-page (le reçu d'une vente, par exemple). L'accueil du tableau de bord est en correspondance exacte : son préfixe ouvrirait toutes les pages. */
export function routeHorsLigneAutorisee(chemin: string): boolean {
  if (chemin === "/dashboard") return true;
  return ROUTES_HORS_LIGNE.some((route) => chemin === route || chemin.startsWith(`${route}/`));
}
