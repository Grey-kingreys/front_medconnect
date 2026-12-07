# T1 : tableau de bord accessible hors ligne (poste desktop)

Demande du porteur (2026-12-07). Révise D744 pour `/dashboard` seulement.

## Problème

Poste desktop hors ligne : `/dashboard` redirige vers `/dashboard/vente` (`VersLaVente`, `src/app/dashboard/layout.tsx`).
Les vues pharmacie appellent l'API en direct (`api_ventes`, `api_pharmacie`, `api_pilotage`, `api_structure`) :
retirer la redirection seule n'afficherait que des erreurs.

## À faire

1. `/dashboard` s'affiche hors ligne, sans redirection, pour un compte de pharmacie. `routes_hors_ligne.ts` :
   `/dashboard` en correspondance **exacte** (piège : le préfixe `/dashboard/` ouvrirait toutes les pages).
   Compte sans structure PHARMACIE hors ligne : `ActionEnLigne`. Supprimer `VersLaVente` devenu inutile.
2. Hors ligne seulement (`horsLigneSurPoste`), les vues lisent la base du poste par les sources existantes :
   ventes par `sourceCaisse().listerVentes`, stock par `sourcePharmacie().chargerStockInfo` (ou `chargerStock`),
   anomalies par `sourcePharmacie().listerAnomalies`. Vues : `ComptoirPharmacie`, `PilotagePharmacie`, `ApercuPharmacie`.
3. Ne pas lancer de lecture tant que l'état du poste est inconnu (`etatPosteAttendu`), et recharger quand
   `horsLigne` change dans les deux sens. Modèle : `src/app/dashboard/ventes/page.tsx`. Une réponse tardive de l'ancienne source ne
   doit pas écraser la nouvelle.
4. Ce qui n'existe pas sur le poste est **masqué**, sans appel réseau et sans erreur : équipe, marge (`MargePeriode`), coûts ou valeur
   du stock si le poste n'a pas la donnée, `AlertesPeremption` si elle ne peut pas se lire localement.
   Vérifier chaque composant enfant monté. Jamais de 0 à la place d'une donnée absente ou incomplète.
5. Hors ligne, une mention visible une seule fois : « Hors connexion : ces chiffres sont ceux de ce poste. »
6. Hors ligne, masquer les liens et raccourcis du tableau de bord vers une route refusée par `routeHorsLigneAutorisee`
   (ordonnances, équipe, structure...), y compris « Autres accès ». Garder les autres.

## Limites

- Aucun changement du comportement en ligne, web comme desktop (mêmes appels, mêmes textes).
- Aucun changement dans `desktop/`, le pont (`contrat_desktop*.ts`, `permissions_pont.ts`) ni le back. Si une donnée manque
  dans le pont, la masquer et le signaler au rapport.
- Ne pas toucher au rattachement du poste à une pharmacie (T2, à venir).
- Pas de refactor non demandé, pas de dépendance, pas de composant neuf si l'existant suffit. Design actuel conservé.
- Français, aucun tiret cadratin ni demi-cadratin, commentaires en français. Next 16 : lire `AGENTS.md`.
- Ne pas commiter, pousser, changer de branche, lancer Electron ni toucher à `%APPDATA%`.

## Tests attendus (écrits avant le code, échec constaté)

- `routeHorsLigneAutorisee("/dashboard")` vrai ; `/dashboard/ordonnances`, `/dashboard/membres`, `/dashboard/stockx` faux.
- Layout hors ligne sur `/dashboard` : contenu affiché, aucun `router.replace` ; compte hors pharmacie : `ActionEnLigne`.
- Chaque vue hors ligne : source locale appelée, aucune fonction `api_*` appelée, mention affichée, éléments sans donnée absents.
- Chaque vue en ligne : API appelée comme avant, pas de mention.
- Passage hors ligne vers en ligne, et inverse : rechargement depuis la bonne source.
- Erreur locale : message d'erreur existant, pas de 0.

## Terminé quand

`npx vitest run`, `npx tsc --noEmit` et `npx eslint <fichiers touchés>` passent, dans `front_medconnect`.
