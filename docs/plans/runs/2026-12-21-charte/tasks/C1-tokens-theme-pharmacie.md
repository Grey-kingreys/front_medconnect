# C1 : tokens de couleur par rôle et thème pharmacie

Décision du porteur (2026-12-21) : la charte graphique fait foi. Référence obligatoire, à lire en entier :
`../docs/CHARTE-APPLICATION.md` (racine du monorepo). Valeurs exactes de la charte : diapositives 26 à 31 et 60
(texte extrait possible avec `python` et `zipfile` sur `../docs/MedConnecte_Charte_Graphique_v1.pptx`, inutile si ce
document suffit).

## But

Poser la fondation : des **tokens de couleur nommés par rôle**, une **bascule `data-theme="pharmacie"`** selon le rôle du
compte connecté, et les classes composées de `src/theme/ui.ts` branchées sur ces tokens. Effet visible attendu : l'espace
pharmacie (web et caisse desktop) passe au vert de la charte, le reste du site garde son aspect actuel.

## À faire

1. **Tokens** (`src/theme/theme.css`) : variables CSS par rôle, en clair et en sombre (`.dark`), avec la bascule
   `[data-theme="pharmacie"]` (et sa combinaison avec `.dark`). Valeurs de la charte, diapositive 60, avec les corrections de
   `CHARTE-APPLICATION.md` (« Écarts corrigés ») :
   - `action` : bleu `#005DBA` ; thème pharmacie : vert 600 `#007A27` (et non `#008E2D`, contraste insuffisant).
   - `action-hover` : `#0050A0` ; pharmacie : vert 700 `#006320`.
   - `action-soft` : `#EDF4FA` ; pharmacie : `#EDF7F0`.
   - `on-action` : `#FFFFFF`.
   - `texte` : ardoise `#29313A` ; `texte-discret` : ardoise 400 `#656B71` (et non `#989CA0`).
   - `surface` `#FFFFFF`, `surface-alt` `#F2F6F8`, `bordure` `#DCE4E9`.
   - `danger` `#C62E22`, `attention` `#B06E00`, `succes` `#008E2D` (pharmacie : `#006320`), `neutre` `#5F6B78`.
   - Mode sombre : à définir à partir des échelles de la charte (ardoise 600 à 800 pour les surfaces, texte clair), chaque
     paire texte sur fond à **4,5:1 minimum** ; le texte sur `action` reste blanc, donc `action` garde une valeur foncée.
   Exposer ces variables à Tailwind 4 (`@theme inline`) sous des noms de rôle, par exemple `bg-action`, `text-on-action`,
   `bg-action-soft`, `text-texte-discret`, `border-bordure`. Les noms décrivent le rôle, jamais la couleur.
   Ne pas supprimer les palettes existantes (`primary`, `secondary`, `accent`...) : le reste du site les emploie encore.
2. **Bascule** : quand le compte connecté appartient à une structure de type `PHARMACIE` (même source que
   `contexte.typeStructure` dans `src/app/dashboard/layout.tsx`, y compris hors ligne sur le poste desktop), poser
   `data-theme="pharmacie"` sur `document.documentElement` (pour que les fenêtres modales rendues hors de l'arbre le
   reçoivent aussi) ; le retirer à la déconnexion, au changement de compte et hors du tableau de bord. Aucun thème vert sur
   les pages publiques ni pour un patient qui cherche une pharmacie. Compatible avec `next-themes` (classe `.dark` sur la
   même balise : ne pas l'écraser).
3. **`src/theme/ui.ts`** : remplacer dans les classes composées les couleurs de marque (`primary-*`, et `secondary-*` s'il
   y en a) par les tokens de rôle : boutons principal et secondaire, anneau de focus, liens, icônes de cartes, carte mise en
   avant, onglets actifs, badges d'information. Couleurs d'état : `danger`, `attention`, `succes`. Texte discret : token
   `texte-discret`. Ne toucher qu'à `ui.ts` côté composants : les classes écrites en dur dans les pages relèvent de C3.
4. **Test de contraste** : un test Vitest qui lit les valeurs des tokens (dans `theme.css` ou dans un module TypeScript
   source unique dont `theme.css` reprend les valeurs, au choix du plus simple) et vérifie, pour les deux thèmes et les deux
   modes : `on-action` sur `action` et `action-hover` 4,5:1 minimum ; `texte` et `texte-discret` sur `surface` et
   `surface-alt` 4,5:1 ; `danger` sur `surface` 4,5:1.
5. **Page interne `src/app/debug/design`** si elle montre la palette : y ajouter les tokens de rôle (outil développeur).

## Limites

- Pas de changement de police (C5, en attente de décision), ni de mise en page, ni du menu ou de l'en-tête (C2), ni des
  classes en dur des pages (C3). Pas de suppression des dégradés existants dans cette tâche.
- Aucune couleur en dur ajoutée dans un composant. Pas de dépendance nouvelle. Pas de refactor non demandé.
- Next 16 : lire `AGENTS.md` et `node_modules/next/dist/docs/` avant d'écrire du code Next. Tailwind 4 : `@theme`.
- Français, aucun tiret cadratin ni demi-cadratin. Ne pas commiter, pousser ni changer de branche.

## Tests attendus

- Test de contraste ci-dessus.
- Bascule : compte pharmacie, attribut posé ; compte hôpital ou patient, absent ; déconnexion, retiré ; mode sombre
  conservé.
- Tests existants des pages pharmacie et de `ui.ts` toujours verts (adapter seulement ceux qui vérifient une classe
  `primary-*` remplacée).

## Terminé quand

Dans `front_medconnect` : `npx vitest run`, `npx tsc --noEmit`, `npx eslint <fichiers touchés>` et `npm run build` passent.
