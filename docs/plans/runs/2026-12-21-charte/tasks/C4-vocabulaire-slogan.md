# C4 : « orientation » au lieu de « diagnostic » pour l'IA, slogan canonique

Référence : `../docs/CHARTE-APPLICATION.md` (racine du monorepo), section des règles retenues.
Branche : `orch/charte-c4-vocabulaire-slogan` (depuis dev).

## 1. Vocabulaire de la fonction d'IA

La fonction d'IA oriente, elle ne diagnostique pas. Tout texte **visible** (interface, métadonnées
`title`/`description`/OpenGraph/Twitter, mots-clés, `manifest.json`, données structurées, CGU,
landing, menu, notifications, e-mails côté front) qui présente l'IA comme un « diagnostic » devient
« orientation » : « Diagnostic IA » → « Orientation IA » ; « pré-diagnostic » → « orientation » ;
« auto-diagnostic » → « orientation » (adapter la phrase pour qu'elle reste française et naturelle,
par ex. « Auto-Diagnostic IA » → « Orientation IA », « diagnostic préliminaire instantané » →
« orientation instantanée »).

**À NE PAS changer :**
- le diagnostic posé par un médecin (champ `diagnostic` des consultations, libellé « Diagnostic »
  dans les formulaires et fiches de consultation du carnet) : c'est un vrai diagnostic médical ;
- les phrases qui disent que l'IA ne remplace pas un diagnostic d'un professionnel (CGU, mise en
  garde de la page IA) : elles sont justes ;
- identifiants, noms de fichiers, routes et URL (`/dashboard/diagnostic`, `createAutoDiagnostic`,
  `AutoDiagnostic`, `og-diagnostic-ia.png`, ids de navigation) : aucun renommage.

## 2. Slogan canonique

« Votre santé connectée et protégée » est le seul slogan. Remplacer les slogans divergents
(par ex. `title` par défaut de `src/app/layout.tsx` « Votre santé connectée en Guinée » →
« MedConnecte : Votre santé connectée et protégée ») là où une phrase tient lieu de slogan : titres
par défaut, manifest, en-tête ou pied de page, page de connexion, données structurées. Ne pas
réécrire les textes descriptifs qui ne sont pas des slogans.

## Règles

- Pas de tiret cadratin ni demi-cadratin. Français correct, accents compris.
- Pas de changement de couleur, de structure ni de logique.
- Tests existants : ne modifier que les attentes portant sur un texte changé.
- Test de garde (modèle `src/theme/polices_systeme.test.ts`) : échoue si « Diagnostic IA »,
  « pré-diagnostic », « auto-diagnostic » ou « diagnostic préliminaire » (insensible à la casse)
  réapparaissent dans un texte de `src/` ou `public/manifest.json` ; les identifiants de code
  (`AutoDiagnostic`, `createAutoDiagnostic`) ne doivent pas déclencher le garde.

## Fin

`npx vitest run`, `npx tsc --noEmit`, `npx eslint` sur les fichiers touchés, `npm run build`.
Rapport : liste des remplacements (avant → après), et ce qui a été volontairement laissé.
