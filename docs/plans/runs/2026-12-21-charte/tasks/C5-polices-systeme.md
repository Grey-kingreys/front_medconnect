# C5 : polices système à l'écran

Référence : `../docs/CHARTE-APPLICATION.md` (décision du porteur du 2026-12-21).
Branche : `orch/charte-c5-polices-systeme` (depuis dev, après C3).

## But

À l'écran, le site et la caisse desktop n'utilisent plus que la pile système :
`system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
Inter et Outfit ne sont plus téléchargées (plus de `next/font/google`), ce qui rend aussi la
caisse indépendante d'internet pour ses polices.

## Travail

- `src/app/layout.tsx` : retirer `Inter`, `Outfit` et leurs variables CSS.
- `src/theme/theme.css` : `--font-sans` et `--font-heading` pointent vers la pile système
  (une seule pile, les titres se distinguent par la graisse, pas par une autre police).
- `src/app/globals.css` : `font-family` du corps sur la pile système.
- Retirer partout les `style={{ fontFamily: "var(--font-outfit…)" }}` et constantes
  équivalentes (ex. `POLICE_TITRE` de `dashboard/structure/BlocModifiable.tsx`), ainsi que les
  classes `font-[...]` qui référencent Inter ou Outfit. Si un objet `style` ne contient que
  `fontFamily`, supprimer l'attribut entier.
- Vérifier `next.config.ts` (CSP `font-src` / `fonts.gstatic.com`) : retirer l'autorisation
  Google Fonts si plus rien ne s'en sert.
- Aucun changement de texte, de couleur ou de structure.
- Test de garde (modèle `src/theme/cadre_charte.test.ts`) : échoue si `next/font/google`,
  `--font-outfit`, `--font-inter`, `Inter` ou `Outfit` réapparaissent dans `src/`.

## Fin

`npx vitest run`, `npx tsc --noEmit`, `npx eslint` sur les fichiers touchés, `npm run build`.
