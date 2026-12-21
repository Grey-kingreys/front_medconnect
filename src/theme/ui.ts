/*
 * Source unique des classes d'interface de MedConnecte.
 * Chaque chaîne est construite uniquement avec les jetons de src/theme/theme.css
 * (text-mc-*, rounded-mc-*, shadow-mc, h-mc-*, p-mc-carte, w-mc-menu...) et les
 * jetons de rôle de la charte (action, texte-discret, danger, attention, succes...) et les gris slate restants.
 * Pour changer une taille ou une couleur partout, on modifie ici ou dans theme.css.
 */

const focus =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-action/40 focus-visible:ring-offset-0";

const boutonBase = `inline-flex items-center justify-center gap-2 h-mc-controle px-4 rounded-mc-moyen text-mc-normal font-medium whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${focus}`;

const champBase = `w-full h-mc-controle px-3 rounded-mc-moyen border border-slate-300 bg-white text-mc-normal text-slate-900 placeholder:text-slate-400 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 focus:border-action ${focus} disabled:opacity-50 disabled:cursor-not-allowed`;

const badgeBase =
  "inline-flex items-center gap-1 rounded-mc-petit px-2 py-0.5 text-mc-legende font-medium";

const alerteBase =
  "flex items-start gap-2 rounded-mc-moyen border px-3 py-2 text-mc-normal";

export const ui = {
  // Échelle de texte
  texte: {
    legende: "text-mc-legende text-texte-discret",
    petit: "text-mc-petit text-slate-600 dark:text-slate-300",
    normal: "text-mc-normal text-slate-900 dark:text-slate-100",
    section: "text-mc-section font-semibold font-heading text-slate-900 dark:text-slate-100",
    page: "text-mc-page font-semibold font-heading text-slate-900 dark:text-slate-100",
    chiffre: "text-mc-chiffre font-semibold tabular-nums text-slate-900 dark:text-slate-100",
  },
  titrePage: "text-mc-page font-semibold font-heading text-slate-900 dark:text-slate-100",

  // Cartes
  carte:
    "rounded-mc-grand border border-slate-200 bg-white p-mc-carte shadow-mc dark:border-slate-800 dark:bg-slate-900",
  carteChiffre: {
    conteneur:
      "flex items-center gap-3 rounded-mc-grand border border-slate-200 bg-white p-mc-carte shadow-mc dark:border-slate-800 dark:bg-slate-900",
    titre: "text-mc-petit text-texte-discret",
    valeur: "text-mc-chiffre font-semibold tabular-nums text-slate-900 dark:text-slate-100",
    icone:
      "flex h-10 w-10 shrink-0 items-center justify-center rounded-mc-moyen bg-action-soft text-texte-action",
  },

  // Variantes de cartes de chiffres (alerte, danger, mise en avant)
  carteChiffreVariantes: {
    iconeAttention:
      "flex h-10 w-10 shrink-0 items-center justify-center rounded-mc-moyen bg-attention-soft text-attention-texte",
    iconeDanger:
      "flex h-10 w-10 shrink-0 items-center justify-center rounded-mc-moyen bg-danger-soft text-danger",
    valeurAttention: "text-mc-chiffre font-semibold tabular-nums text-attention-texte",
    valeurDanger: "text-mc-chiffre font-semibold tabular-nums text-danger",
    conteneurAccent:
      "flex items-center gap-3 rounded-mc-grand bg-action p-mc-carte text-on-action shadow-mc",
    iconeAccent:
      "flex h-10 w-10 shrink-0 items-center justify-center rounded-mc-moyen bg-white/20 text-white",
    titreAccent: "text-mc-petit text-white/80",
    valeurAccent: "text-mc-chiffre font-semibold tabular-nums text-white",
    noteAccent: "text-mc-legende text-white/90",
  },

  // Filtres en segments (boutons à état)
  filtre: {
    groupe:
      "inline-flex flex-wrap items-center gap-1 rounded-mc-moyen border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900",
    base: "h-mc-controle-petit rounded-mc-petit px-3 text-mc-petit font-medium whitespace-nowrap transition-colors",
    inactif: "text-texte-discret hover:text-texte-action",
    actif: "bg-surface-alt text-texte-action",
    actifAttention: "bg-attention-soft text-attention-texte",
    actifDanger: "bg-danger-soft text-danger",
  },

  // Fenêtres de dialogue
  dialogue: {
    fond: "absolute inset-0 bg-slate-950/50",
    panneau:
      "relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-mc-grand border border-slate-200 bg-white p-mc-carte shadow-mc animate-slide-up dark:border-slate-800 dark:bg-slate-900",
    iconeAttention:
      "flex h-10 w-10 shrink-0 items-center justify-center rounded-mc-moyen bg-attention-soft text-attention-texte",
    // Icône de confirmation de suppression (grande)
    iconeDanger:
      "flex h-14 w-14 shrink-0 items-center justify-center rounded-mc-moyen bg-danger-soft text-danger",
    // Panneau étroit (max-w-sm) pour les confirmations courtes
    panneauEtroit:
      "relative max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-mc-grand border border-slate-200 bg-white p-mc-carte shadow-mc animate-slide-up dark:border-slate-800 dark:bg-slate-900",
    erreurChamp: "text-mc-normal text-danger",
    // Panneaux sans marge interne (en-tête et corps gérés par la fenêtre) : large (max-w-xl) et très large (max-w-3xl, colonne)
    panneauLarge:
      "relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-mc-grand border border-slate-200 bg-white shadow-mc animate-scale-in dark:border-slate-800 dark:bg-slate-900",
    panneauTresLarge:
      "relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-mc-grand border border-slate-200 bg-white shadow-mc animate-scale-in outline-none dark:border-slate-800 dark:bg-slate-900",
  },

  // Tableaux
  tableau: "w-full border-collapse text-left text-mc-normal",
  enteteTableau: "border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50",
  celluleEntete:
    "px-3 py-2 text-mc-legende font-semibold uppercase tracking-wide text-texte-discret",
  // En-tête serré pour les tableaux de saisie denses (réception d'une facture papier)
  celluleEnteteSerree:
    "px-1 py-2 text-[11px] font-semibold uppercase leading-tight text-texte-discret",
  ligneTableau:
    "h-mc-ligne border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40",
  cellule: "px-3 text-mc-normal text-slate-900 dark:text-slate-100",
  // Colonne d'actions collée à droite quand le tableau défile (fond opaque, qui suit le survol de la ligne)
  enteteActions:
    "sticky right-0 border-l border-slate-200 bg-slate-50 shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.08)] dark:border-slate-800 dark:bg-slate-800",
  celluleActions:
    "sticky right-0 border-l border-slate-200 bg-white px-2 shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.08)] group-hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:group-hover:bg-slate-800",

  // Boutons
  bouton: {
    primaire: `${boutonBase} bg-action text-on-action hover:bg-action-hover`,
    secondaire: `${boutonBase} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800`,
    danger: `${boutonBase} bg-danger-fond text-on-action hover:bg-danger-fond-hover`,
    // Bouton sans bordure ni fond (annuler, pagination)
    discret: `${boutonBase} text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800`,
    icone: `inline-flex h-mc-controle w-mc-controle items-center justify-center rounded-mc-moyen text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800 ${focus}`,
    iconePetit: `inline-flex h-mc-controle-petit w-mc-controle-petit shrink-0 items-center justify-center rounded-mc-moyen text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800 ${focus}`,
    petit: `inline-flex items-center justify-center gap-1.5 h-mc-controle-petit px-3 rounded-mc-moyen text-mc-petit font-medium whitespace-nowrap bg-action text-on-action transition-colors hover:bg-action-hover disabled:opacity-50 disabled:cursor-not-allowed ${focus}`,
  },

  // Formulaires
  champ: champBase,
  select: `${champBase} pr-8`,
  // Zone de texte : même aspect que champ, hauteur minimale au lieu d'une hauteur fixe
  zoneTexte:
    "w-full min-h-[var(--spacing-mc-controle)] px-3 py-2 resize-y rounded-mc-moyen border border-slate-300 bg-white text-mc-normal text-slate-900 placeholder:text-slate-400 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 focus:border-action focus:outline-none focus-visible:ring-2 focus-visible:ring-action/40 focus-visible:ring-offset-0 disabled:opacity-50 disabled:cursor-not-allowed",
  label: "mb-1 block text-mc-petit font-medium text-slate-700 dark:text-slate-300",

  // Pastilles d'état
  badge: {
    neutre: `${badgeBase} bg-neutre-soft text-neutre`,
    succes: `${badgeBase} bg-succes-soft text-succes-texte`,
    attention: `${badgeBase} bg-attention-soft text-attention-texte`,
    danger: `${badgeBase} bg-danger-soft text-danger`,
    info: `${badgeBase} bg-action-soft text-texte-action`,
  },

  // Messages
  alerte: {
    erreur: `${alerteBase} border-danger/30 bg-danger-soft text-danger`,
    attention: `${alerteBase} border-attention/30 bg-attention-soft text-attention-texte`,
    info: `${alerteBase} border-action/30 bg-action-soft text-texte-action`,
    succes: `${alerteBase} border-succes/30 bg-succes-soft text-succes-texte`,
  },

  // Menu latéral : surfaces et bordures par les jetons de rôle, sans dégradé, flou ni ombre
  menu: {
    conteneur: "flex w-mc-menu flex-col gap-1 border-r border-bordure bg-surface p-2",
    conteneurReplie: "flex w-mc-menu-replie flex-col items-center gap-1 border-r border-bordure bg-surface p-2",
    lien: "flex h-mc-controle items-center gap-3 rounded-mc-moyen px-3 text-mc-normal text-texte-discret transition-colors hover:bg-surface-alt hover:text-texte",
    // Entrée active : texte en gras (charte, diapositive 65) et trait à gauche
    lienActif:
      "relative flex h-mc-controle items-center gap-3 rounded-mc-moyen bg-action-soft px-3 text-mc-normal font-bold text-texte-action",
    titreGroupe: "px-3 pb-1 pt-3 text-mc-legende font-bold uppercase tracking-wide text-texte-discret",
    // Trait à gauche du lien actif (le lien actif est en position relative)
    indicateurActif: "absolute left-0 top-1/2 h-3/5 w-0.75 -translate-y-1/2 rounded-r-full bg-action",
    // Cadre fixe du menu du tableau de bord (la largeur vient de cadreOuvert ou cadreReplie)
    cadre:
      "fixed left-0 top-0 z-50 flex h-full flex-col overflow-visible border-r border-bordure bg-surface transition-all duration-300 ease-in-out print:hidden",
    cadreOuvert: "w-mc-menu",
    cadreReplie: "w-mc-menu-replie",
    // Décalage du contenu principal, identique aux largeurs du cadre
    decalageOuvert: "lg:ml-mc-menu",
    decalageReplie: "lg:ml-mc-menu-replie",
    superposition: "fixed inset-0 z-40 bg-texte/50 print:hidden lg:hidden",
    // Fond de la page et en-tête mobile
    fondPage: "min-h-screen bg-surface-alt transition-colors duration-300 print:min-h-0 print:bg-white",
    enTeteMobile:
      "sticky top-0 z-30 flex items-center justify-between border-b border-bordure bg-surface p-4 print:hidden lg:hidden",
    boutonMenuMobile:
      "rounded-mc-moyen p-2 text-texte-discret transition-colors hover:bg-surface-alt hover:text-texte",
    // Logo et en-tête
    enTete: "flex h-14 items-center gap-1 border-b border-bordure px-3",
    logoImage: "transition-transform duration-300 group-hover:scale-105",
    // Nom écrit en texte ordinaire à côté du symbole (jamais un faux logo)
    logoTexte: "text-mc-section font-bold tracking-tight text-texte",
    // Bloc profil : la couleur de l'avatar vient du thème du rôle (action)
    zoneProfil: "border-b border-bordure p-2",
    profil: "group flex items-center gap-3 rounded-mc-moyen p-2 transition-colors hover:bg-surface-alt",
    avatar: "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-mc-moyen bg-action",
    avatarInitiales: "text-mc-petit font-bold text-on-action",
    avatarPastille: "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface bg-succes",
    profilNom: "truncate text-mc-normal font-bold text-texte transition-colors group-hover:text-texte-action",
    profilRole: "text-mc-legende font-normal text-texte-discret",
    flecheProfil: "h-4.5 w-4.5 shrink-0 text-texte-discret transition-colors group-hover:text-texte-action",
    // Navigation et icônes
    navigation: "flex-1 space-y-1 overflow-y-auto p-2 scrollbar-thin",
    icone: "h-4.5 w-4.5 shrink-0",
    // Bas du menu
    bas: "space-y-1 border-t border-bordure p-2",
    lienDanger:
      "flex h-mc-controle w-full items-center gap-3 rounded-mc-moyen px-3 text-mc-normal text-texte-discret transition-colors hover:bg-danger-soft hover:text-danger",
    ligneTheme: "flex h-mc-controle items-center justify-between px-3",
    ligneThemeTexte: "text-mc-normal text-texte-discret",
  },
} as const;
