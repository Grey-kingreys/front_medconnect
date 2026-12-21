# T2 : un poste peut changer de pharmacie (poste desktop)

Demande du porteur (2026-12-21). Révise D741 (« un poste appartient à une seule pharmacie, fixée une fois ») :
un PC peut changer d'utilisateur, et un testeur se connecte avec des comptes de pharmacies différentes.
Aujourd'hui, un compte d'une autre pharmacie voit « Ce poste est rattaché à une autre pharmacie. » et ne peut rien faire.

## Principe retenu : une base par pharmacie, jamais de suppression

- La base **active** reste à son emplacement actuel : `userData/caisse.sqlite` (avec `-wal` et `-shm`). Aucun autre chemin
  du code ne change.
- Les bases des autres pharmacies sont **rangées** dans `userData/pharmacies/<structureId>/` (les trois fichiers ensemble).
- `cle-base.bin`, `appareil.json` et `journal.log` restent communs au poste (même clé, même `appareilId` : le serveur
  n'impose l'unicité de `appareilId` que par point de vente, `@@unique([pointDeVenteId, appareilId])`).
- Les opérations pas encore envoyées de l'ancienne pharmacie restent dans sa base rangée et partiront quand un compte de
  cette pharmacie se reconnectera sur ce poste. Rien n'est supprimé.

## À faire

1. **Déclencheur** (`desktop/coeur/passerelle.ts`, `confirmerIdentite`) : identité confirmée par le serveur (`/auth/me`), droit
   `caisse:utiliser`, poste déjà rattaché à une **autre** structure : appeler une nouvelle dépendance
   `changerDePharmacie({ depuis, vers })` au lieu de rester bloqué. Rien d'autre ne la déclenche (aucun nouveau canal IPC :
   le rendu ne peut pas provoquer de bascule). Hors ligne, pas de confirmation, donc pas de bascule.
2. **Bascule** (processus principal, `desktop/electron/`) : arrêter le service de synchro et attendre la fin du cycle en vol
   (borne de 4 s, comme `will-quit`), écrire `userData/bascule-pharmacie.json` `{ depuis, vers }`, fermer la base, puis
   `app.relaunch()` et `app.exit(0)`. Avant la relance, une boîte d'information en français (pas en mode sonde) :
   « Ce poste passe à votre pharmacie. Les données de l'autre pharmacie restent sur ce poste » et, s'il y en a, le nombre
   d'opérations pas encore envoyées, qui « partiront à la prochaine connexion d'un compte de cette pharmacie ».
   Le `will-quit` existant ne doit pas installer de mise à jour pendant une bascule.
3. **Déplacement des fichiers au démarrage** (`desktop/electron/demarrage.ts`, `ouvrirCaisse`, avant toute ouverture de la
   base, donc fichiers fermés) : si `bascule-pharmacie.json` existe, ranger les fichiers actifs dans `pharmacies/<depuis>/`,
   puis ramener ceux de `pharmacies/<vers>/` s'ils existent (sinon le poste part d'une base vide, qui se rattachera à `vers`),
   puis supprimer `bascule-pharmacie.json`. Chaque étape doit être **reprenable** après une coupure au milieu (tester
   l'existence avant de déplacer, ne jamais écraser une base existante : en cas de conflit, arrêt avec message et journal,
   aucun fichier perdu). Journal dans `journal.log` (noms de structure seulement, aucun jeton ni vente).
   Écrire cette logique comme une fonction pure du cœur ou d'un module testable, le système de fichiers injecté
   (modèle : `coeur/base_illisible.ts` et `electron/fichiers.ts`).
4. **Garde anti-boucle** : si après la relance la base active est encore rattachée à une autre structure que le compte, ne pas
   relancer une seconde fois de suite ; garder le message actuel et journaliser.
5. Vérifier que les contrôles existants du démarrage restent justes après une bascule : base vide suspecte
   (`baseSuspecteSurDisque`), cohérence `appareil.json` et base (`fixerAppareil`), base en retard (D752), chiffrement.
6. Bandeau hors ligne (`src/components/caisse/BandeauPoste.tsx`) : quand `autrePharmacie` est vrai, le texte devient
   « Ce poste est utilisé par une autre pharmacie. Connectez-vous à internet pour passer à la vôtre. »
7. Documentation : `desktop/README.md` (dossier des données, section support) et `desktop/NOTICE-INSTALLATION.md` si elle
   parle du rattachement.

## Limites

- Aucun changement du back, du web, du comportement en ligne hors bascule, ni du pont (`contrat_desktop*.ts`,
  `permissions_pont.ts`) sauf nécessité signalée au rapport.
- Pas de refactor non demandé, pas de dépendance nouvelle. Français, aucun tiret cadratin ni demi-cadratin.
- Ne pas commiter, pousser, changer de branche, lancer Electron ni toucher au vrai `%APPDATA%`.

## Tests attendus (écrits avant le code, échec constaté)

- Passerelle : bascule demandée pour un compte confirmé d'une autre pharmacie avec `caisse:utiliser` ; jamais pour la même
  pharmacie, ni sans `caisse:utiliser`, ni pour un poste pas encore rattaché (rattachement normal).
- Déplacement : base active rangée et base de `vers` ramenée ; `vers` inconnue : départ à vide ; reprise après une coupure à
  chaque étape ; conflit (destination déjà occupée) : arrêt sans perte ; `-wal` et `-shm` toujours déplacés avec la base.
- Aller-retour A vers B vers A : les données de A (vente non envoyée comprise) sont retrouvées intactes.
- Garde anti-boucle.

## Terminé quand

Dans `front_medconnect/desktop` : `npx vitest run` et `npx tsc --noEmit` passent. Dans `front_medconnect` (si le bandeau
change) : `npx vitest run` sur les tests touchés, `npx tsc --noEmit`, `npx eslint <fichiers touchés>`.
