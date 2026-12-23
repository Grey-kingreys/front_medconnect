# C6 : reste du site à la charte (thème bleu)

Référence : `../docs/CHARTE-APPLICATION.md` et fiches C1 à C5 du même dossier.
Branche : `orch/charte-c6-reste-du-site` (depuis dev, après C4).

## But

Les pages hors pharmacie (public, connexion, patient, médecin, hôpital, administration) n'utilisent
plus que les tokens `--mc-*` de `src/theme/theme.css` et les classes de `src/theme/ui.ts`, comme les
pages pharmacie depuis C3. Hors `data-theme="pharmacie"`, `action` vaut le bleu de la charte : rien
à coder par rôle.

## Correspondances (identiques à C3)

slate-500/600 → `texte-discret` ; slate-700/800/900 → `texte` ; slate-50/100 en fond →
`surface-alt` ; blanc en fond → `surface` ; bordures → `bordure` ; rose/red → `danger` (fond plein :
`danger-fond`, survol `danger-fond-hover`) ; primary/secondary/accent/blue/indigo/purple/violet/cyan/
teal/sky → `action` (texte `texte-action`, fond doux `action-soft`, survol `action-hover`, texte sur
action `on-action`) ; emerald/green → `succes` (texte `succes-texte`) ; amber/orange/yellow →
`attention` (texte `attention-texte`) ; classes `dark:*` de couleur supprimées ; ombres au plus
`shadow-sm` ; aucun dégradé (`bg-gradient-*`, `from-/via-/to-`), aucun flou (`backdrop-blur*`,
`blur-*` décoratif), aucun fond translucide sauf le voile des modales `bg-texte/50`. `bg-neutre` est
clair en mode sombre : jamais de texte blanc dessus. Aucun texte illisible, survols compris.

Tuiles d'icônes décoratives : une seule teinte `bg-action-soft text-texte-action` (pas une couleur
par carte). Les couleurs de sens restent (SOS et urgence = `danger`, alerte = `attention`).

## Exceptions admises

- Graphiques (Recharts, Mapbox) qui exigent une chaîne de couleur : `var(--mc-action)`,
  `var(--mc-succes)`, etc., pas d'hexadécimal.
- Couleurs de métadonnées (`themeColor`, `theme_color`) : `#005DBA` admis.
- `src/app/debug/` : hors périmètre (outil interne).
- Reçus ou documents imprimés : noir sur blanc admis.

## Règles

- Uniquement des classes (et chaînes de couleur des graphiques) : aucun texte, logique ni
  structure. Une icône purement décorative (étincelles, halos) peut être retirée avec son import.
- Pas de tiret cadratin ni demi-cadratin.
- Tests : ne modifier que les attentes portant explicitement sur une ancienne classe de couleur.
- Ne pas toucher aux tests de garde existants : l'orchestrateur ajoute un garde global à la fin.
- Le pre-commit lint tous les fichiers touchés : erreur eslint préexistante corrigée si triviale
  et sans effet, sinon désactivation ciblée en tête de fichier (après "use client") précédée de
  `// Dette préexistante, backlog points 21 et 22`.

## Lots (en parallèle, fichiers disjoints)

- **C6-A1 (carnet et suivi médical)** : `src/app/dashboard/carnet/` (tout le dossier),
  `vaccinations`, `consultations`, `analyses`, `accueil`, `patients`, et les composants
  `DoctorAddRecordModal`, `modals/ShareDossierModal`.
- **C6-A2 (orientation, rendez-vous, carte, urgence)** : `src/app/dashboard/diagnostic`,
  `rendez-vous`, `mes-structures`, `pharmacies`, `map`, et les composants `GlobePicker`,
  `EmergencyButton`, `EmergencyListener`.
- **C6-B (administration)** : `src/app/dashboard/super-admin`, `structures`, `utilisateurs`,
  `src/lib/navigation_tableau_de_bord.ts` (champs `degrade`/`couleur` : s'ils ne sont plus lus
  nulle part, les vider ou les retirer avec leurs types ; sinon les passer aux tokens),
  `src/components/DashboardCharts.tsx`, `src/components/charts/`, `modals/CreateStructureModal`,
  `modals/EditStructureModal`, `modals/StructureDeleteModal`.
- **C6-C (public et connexion)** : `src/app/auth/` (tout le dossier), `src/app/catalogue`,
  `not-found.tsx`, `layout.tsx`, `cgu`, `rgpd`, `mentions-legales`, `confidentialite`, et les
  composants `HeroSection`, `Navbar`, `Footer`, `FeaturesSection`, `HowItWorksSection`,
  `PricingSection`, `TestimonialsSection`, `StatsSection`, `CTASection`, `ComptesDemo`,
  `LoadingSpinner`, `ReglesMotDePasse`.

## Fin (par lot)

`npx tsc --noEmit`, `npx eslint` sur les fichiers du lot, `npx vitest run` sur les tests voisins
des fichiers du lot. Le run complet et le build sont faits par le vérificateur.
