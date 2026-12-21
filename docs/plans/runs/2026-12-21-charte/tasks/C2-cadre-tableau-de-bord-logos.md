# C2 : cadre du tableau de bord, logos officiels et icônes d'application

Suite de C1 (tokens par rôle, fusionnée). Référence obligatoire : `../docs/CHARTE-APPLICATION.md` (racine du monorepo).
Règles de la charte qui s'appliquent ici : logo (diapositives 16 à 24), navigation (65), formes et ombres (38),
icône d'application et favicon (23, 47), thème par rôle (31).

## Fichiers déjà posés par l'orchestrateur

`public/images/marque/` : les cinq logos officiels, tirés de la charte : `mc_vertical.png` (couleur, symbole au-dessus du
mot, fond transparent), `mc_vertical_blanc.png` (blanc, pour fond ardoise ou de couleur), `mc_large.png` (cadrage large),
`mc_symbole.png` (symbole seul, couleur), `mc_symbole_blanc.png` (symbole seul, blanc). Le verrouillage horizontal
(symbole à gauche, mot à droite) **n'existe pas** : ne jamais le recomposer.

## À faire

1. **Logo partout** : remplacer `/images/logo.png` (ancien logo en dégradé, abandonné par la charte) par les fichiers
   officiels, dans tous les fichiers qui l'emploient (`grep -rn "logo.png" src`) : tableau de bord, `auth/layout.tsx`,
   `not-found.tsx`, `Navbar`, `Footer`, `CTASection`, `LoadingSpinner`, `StructuredData` (adresse absolue du logo pour les
   moteurs de recherche), test du reçu. Choix du fichier selon la place disponible et le fond :
   - moins de 140 px de large, ou à côté d'un texte : **symbole seul** (`mc_symbole`, ou `mc_symbole_blanc` sur fond foncé) ;
   - au moins 140 px : `mc_vertical` (ou `_blanc` sur fond foncé) ;
   - le mot « MedConnecte » n'est **jamais** réécrit en texte stylé à côté du symbole comme un faux logo (aujourd'hui
     « Med » plus « Connecte » en dégradé dans le menu et l'en-tête mobile) : à côté du symbole, le nom s'écrit en texte
     ordinaire de l'interface (couleur `texte`, sans dégradé), ou le symbole reste seul avec un `alt` « MedConnecte ».
   Supprimer `public/images/logo.png` seulement si plus rien ne l'emploie (vérifier aussi `public/`, `manifest.json`,
   `desktop/` et les métadonnées de `src/app/layout.tsx`).
2. **Cadre du tableau de bord** (`src/app/dashboard/layout.tsx`, classes `ui.menu.*` de `src/theme/ui.ts`) : menu latéral,
   en-tête mobile, bandeaux, superposition. Aucun dégradé, aucun flou d'arrière-plan (`backdrop-blur`), aucun fond
   translucide derrière un texte (`bg-white/80` et semblables), aucune ombre sauf fenêtre modale. Surfaces et bordures par
   les tokens de C1 (`surface`, `surface-alt`, `bordure`, `texte`, `texte-discret`) au lieu de `slate-*` et des couleurs en
   dur (`dark:bg-[#030712]/80`...). Entrée active : charte diapositive 65 (texte en gras ; garder l'indicateur existant
   s'il est conforme). Couleur donnée par le thème du rôle (C1), jamais par l'écran. L'avatar du menu perd ses dégradés.
3. **Icônes d'application** (symbole seul, sur fond blanc, marge de 18 % de la largeur, sans contour ni ombre, charte
   diapositive 23) : régénérer `public/icons/icon-192x192.png`, `icon-512x512.png`, `apple-touch-icon.png` (180 px) et
   `src/app/favicon.ico` (16 et 32 px) à partir de `public/images/marque/mc_symbole.png`, avec un petit script Node
   utilisant `sharp` s'il est déjà installé (`node_modules/sharp`), sinon le signaler sans ajouter de dépendance. Le script
   reste dans `scripts/` pour pouvoir régénérer. **`desktop/electron-builder.yml` utilise `../public/icons/icon-512x512.png`
   comme icône de la caisse** : vérifier que le nouveau fichier convient (512 px, PNG) ; ne rien changer d'autre dans
   `desktop/`. Mettre à jour `public/manifest.json` si une couleur de thème y est en dur (`theme_color`, `background_color`)
   avec les valeurs de la charte.

## Limites

- Pas de changement de police (C5), ni du contenu des pages (C3 pour les pages pharmacie, C6 pour le reste), ni de la
  mise en page des pages publiques au-delà du remplacement du logo.
- Aucune couleur en dur ajoutée, tokens de C1 seulement. Pas de dépendance nouvelle. Pas de refactor non demandé.
- Accessibilité : chaque image de logo a un `alt` juste (« MedConnecte » si elle porte le nom, `alt=""` si le nom est
  écrit juste à côté) ; contrastes garantis par les tokens.
- Next 16 : lire `AGENTS.md` et `node_modules/next/dist/docs/` (composant `Image`, métadonnées, `favicon.ico`).
- Français, aucun tiret cadratin ni demi-cadratin. Ne pas commiter, pousser ni changer de branche.

## Tests attendus

- Plus aucune référence à `/images/logo.png` dans `src/` (test ou contrôle par recherche).
- Tableau de bord : le logo est un fichier de `/images/marque/` ; aucune classe `gradient`, `backdrop-blur`, `bg-white/`
  ni couleur hexadécimale en dur dans `dashboard/layout.tsx` et `ui.menu` (test qui lit les sources, sur le modèle de
  `src/theme/tokens_roles.test.ts`).
- Tests existants verts (adapter seulement ceux qui vérifiaient l'ancien logo ou les anciennes classes).

## Terminé quand

Dans `front_medconnect` : `npx vitest run`, `npx tsc --noEmit`, `npx eslint <fichiers touchés>` et `npm run build` passent.
