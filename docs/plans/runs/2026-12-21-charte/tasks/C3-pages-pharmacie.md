# C3 : pages pharmacie à la charte

Référence : `../docs/CHARTE-APPLICATION.md` (racine du monorepo) et fiches C1 et C2 du même dossier.
Branche : `orch/charte-c3-pages-pharmacie` (depuis dev, après C2).

## But

Les pages de l'espace pharmacie (aussi servies dans la caisse desktop) n'utilisent plus que les
tokens `--mc-*` de `src/theme/theme.css` (via les classes Tailwind déjà exposées : `bg-surface`,
`bg-surface-alt`, `border-bordure`, `text-texte`, `text-texte-discret`, `bg-action`,
`text-on-action`, `text-texte-action`, `bg-action-soft`, `danger*`, `attention*`, `succes*`,
`neutre*`) et les classes composées de `src/theme/ui.ts`. Ainsi le vert pharmacie, le mode
sombre et les contrastes corrigés suivent automatiquement.

## Règles

- Plus de `bg-gradient-*`, `from-*/to-*`, `backdrop-blur*`, fonds translucides (`bg-white/80`…),
  hexadécimal en dur, `slate-*`, `gray-*`, ni couleurs Tailwind nommées (`blue-500`,
  `emerald-600`, `red-50`…) dans le périmètre.
- Sens des couleurs : action principale = `action` ; erreur, rupture, suppression = `danger` ;
  péremption proche, écart, avertissement = `attention` ; réussi, payé, synchronisé = `succes` ;
  états neutres = `neutre`. Ne pas inventer de nouvelle couleur ; s'il manque un token, le signaler
  dans le rapport plutôt que d'en créer un.
- Ombres : au plus `shadow-sm` sur les cartes, aucune ombre colorée. Coins : garder l'existant.
- Les graphiques (`src/components/charts`) sont hors périmètre.
- Aucun changement de comportement, de texte ou de structure : uniquement des classes.
  Les tests existants doivent passer sans modification de leurs attentes (sauf attente
  portant explicitement sur une ancienne classe de couleur).
- Ajouter un test de garde (sur le modèle de `src/theme/cadre_charte.test.ts`) qui lit les
  sources du périmètre et échoue si un motif interdit réapparaît.

## Lots

- **C3a** : `src/components/pharmacie/`, `src/components/caisse/`, et `src/app/dashboard/`
  `vente`, `ventes`, `caisse`, `clotures`, `poste`, `anomalies`.
- **C3b** : `src/app/dashboard/` `stock`, `receptions`, `inventaire`, `credits`, `appareils`,
  `medicaments`. Étendre le test de garde de C3a à ces dossiers.

## Fin

`npx vitest run`, `npx tsc --noEmit`, `npx eslint` sur les fichiers touchés, verts.

## Lot C3c (ajouté après revue du porteur, captures du 2026-12-21)

Pages vues par la pharmacie mais partagées avec les autres rôles, oubliées par C3a et C3b :
`src/app/dashboard/page.tsx` (accueil : bandeau et nom en dégradé, icône `Sparkles` décorative à
retirer, bouton « Nouvelle vente » bleu en dur, tuiles « Autres accès » à icônes en dégradé
multicolores, titre de carte devenu illisible au survol), `src/components/dashboard/`,
`src/app/dashboard/structure/` (cartes « Équipe » en dégradé) et `src/app/dashboard/membres/`
(filtres bleu et violet, chiffres colorés).

Mêmes règles que C3a et C3b. Les tokens s'adaptent au rôle (vert pharmacie, bleu ailleurs) : ne
rien coder en dur par rôle. Tuiles d'icônes : une seule teinte, `bg-action-soft text-texte-action`
(pas une couleur par carte). Les icônes d'état gardent leur sens (danger, attention). Ajouter ces
chemins au PERIMETRE du test de garde.

## Lot C3d (après revue du porteur : page Mon profil, 2026-12-21)

Tout le reste de ce qu'un compte pharmacie peut voir, recensé par l'orchestrateur à partir du menu
(`src/lib/navigation_tableau_de_bord.ts`) et des imports :

- **C3d-1** : `src/theme/ui.ts` (classes composées restantes en `slate-*` et couleurs nommées,
  partagées par tout le tableau de bord), `src/app/dashboard/profil/` (avatar en dégradé violet,
  pastille de rôle violette, boutons « Modifier » et « Changer » bleu et violet pâles, carte
  « Dernière modification » grise et illisible, halo du bandeau), et les composants communs
  `NotificationBell`, `Toast`, `ThemeSwitcher`, `InstallAppButton`, `PWAInstallButton`,
  `PageNonDisponible`, `FileUpload`.
- **C3d-2** : `src/app/dashboard/chat/`, `ordonnances/`, `catalogue/`, les composants
  `OrdonnanceMedicamentsInput`, `QrScanner`, et les modales utilisées par la pharmacie :
  `DeleteConfirmModal`, `ImportStockModal`, `MapModal`, `MemberDeleteModal`, `StockModal`,
  `StructureModal`, `UserModal`.

Mêmes règles et correspondances que C3a à C3c. Ajouter ces chemins au PERIMETRE du test de garde.
Les couleurs de rôle (pastille « Pharmacien », avatar) passent à `action` / `action-soft` : le
token suit déjà le type de structure.
