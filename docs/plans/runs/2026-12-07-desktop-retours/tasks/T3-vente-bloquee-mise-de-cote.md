# T3 : débloquer une opération bloquée à l'envoi (poste desktop, D754)

Demande du porteur (2026-12-21) : « il faut un moyen de la débloquer ». Révise D754.

## Problème

Une opération que le serveur refuse par son format (400 sur l'envoi, 413 sur une opération seule, statut de résultat
inconnu) reste `A_ENVOYER` en tête de file : plus rien de ce poste n'arrive au serveur (`bloquerEnvoi`,
`desktop/coeur/synchro.ts`). Le poste vend toujours, mais rien ne se synchronise, sans issue.
Sur un 400 d'un lot de plusieurs opérations, on ne sait même pas laquelle est en cause.

## Principe retenu

- Le poste **isole** l'opération en cause, puis le titulaire peut la **mettre de côté** depuis la page « Ce poste ».
- Mise de côté : l'opération n'est jamais supprimée. Elle reste dans la base du poste, avec un statut local `MIS_DE_COTE`,
  et n'est plus envoyée.
- Pour ne pas laisser de trou dans la séquence du poste (le serveur retiendrait toutes les opérations suivantes 24 h,
  D642), le poste envoie **à la même séquence** une petite opération `OPERATION_ECARTEE` qui remplace l'opération en cause.
  Le serveur l'applique : il avance la séquence et crée une anomalie pour le titulaire.

## À faire, back (`back_medconnect`, branche `orch/desktop-vente-bloquee`)

1. Nouveau type d'opération de synchro `OPERATION_ECARTEE` (`TYPES_EVENEMENT`, `src/pharmacie/dto/synchro.dto.ts`) :
   `{ evenementIdEcarte: uuid, typeEcarte: un type de TYPES_EVENEMENT, motif: "400" | "413" | "STATUT_INCONNU",
   resume?: chaîne de 200 caractères au plus }`. Validation comme les autres corps (whitelist, champs inconnus refusés).
2. Application (`synchro.service.ts`, même aiguillage que `VENTE`, `SORTIE_STOCK`...) : aucune écriture de stock ni de
   caisse ; crée une anomalie d'un nouveau type `OPERATION_ECARTEE` (libellé : « Opération du poste mise de côté »,
   `domaine/anomalies.ts` et `dto/anomalies.dto.ts`) rattachée au poste, au titulaire comme les autres anomalies du poste,
   avec le type écarté, le motif et le résumé. Idempotente comme les autres (même `evenementId` : `DEJA_APPLIQUE`).
3. Si le type d'anomalie est une énumération Prisma : migration additive seulement, à signaler dans le rapport.
4. Tests du service : application, idempotence, corps invalide refusé, séquence avancée.

## À faire, desktop (`front_medconnect`, branche `orch/desktop-vente-bloquee`)

1. **Isoler** (`coeur/synchro.ts`) : sur un 400 d'un lot de plusieurs opérations, couper le lot en deux comme pour le 413,
   jusqu'à l'opération seule. L'opération seule en cause (400, 413, statut inconnu) est mémorisée dans l'état du moteur :
   identifiant, type, motif. Le message `MESSAGE_ENVOI_BLOQUE` reste ; l'état du poste expose en plus l'opération bloquée
   (type et heure seulement, aucun contenu de vente) au rendu.
2. **Mettre de côté** (cœur et passerelle) : nouvelle fonction du pont `poste:mettreDeCote(evenementId)`, permission
   `caisse:superviser` (titulaire), contrôlée par la passerelle comme les autres (table `permissions_pont.ts`, schéma Zod
   dans `contrat_desktop_schemas.ts`, canal enregistré par `ipc.ts`, préchargement `preload.ts`). Refusée si cet identifiant
   n'est pas l'opération bloquée connue. Dans une même transaction locale : statut `MIS_DE_COTE` pour l'opération, et
   création d'une opération `OPERATION_ECARTEE` qui **reprend sa séquence**, au statut `A_ENVOYER`. Puis déclencher un cycle.
   Migration additive du schéma local si un statut ou une colonne manque (`coeur/schema.ts`).
3. Une opération `MIS_DE_COTE` n'est jamais renvoyée, jamais purgée, et n'empêche pas une mise à jour de s'installer
   (`peutInstaller`, `maj_regle.ts`).
4. **Écran** (`src/app/dashboard/poste`) : quand une opération est bloquée, encadré d'alerte : « Une opération de ce poste
   ne passe pas (vente du <date heure>). Les envois sont arrêtés. » ; pour un compte qui a `caisse:superviser`, bouton
   « Mettre cette opération de côté » avec confirmation (« Elle restera enregistrée sur ce poste et sera signalée dans les
   anomalies. Les envois reprendront. ») ; pour les autres : « Prévenez le titulaire de la pharmacie. ». Design existant.
5. `desktop/README.md` (section support) : ce que fait la mise de côté, où reste l'opération.

## Limites

- Aucun autre changement de comportement de la synchro (photographie, plages, rejets `REJETE` inchangés).
- Pas de refactor non demandé, pas de dépendance nouvelle. Français, aucun tiret cadratin ni demi-cadratin.
- Le corps d'une vente ne sort jamais du poste par ce mécanisme (seul un résumé sans donnée de patient : type et total).
- Ne pas commiter, pousser, changer de branche, lancer Electron ni toucher au vrai `%APPDATA%`.

## Tests attendus (écrits avant le code, échec constaté)

- Synchro : lot de 3 avec la deuxième fautive (400) : la première passe, la deuxième est isolée et mémorisée, rien n'est
  perdu ; 413 seul et statut inconnu : mémorisés aussi.
- Mise de côté : refusée sans `caisse:superviser`, refusée pour un autre identifiant ; acceptée : statut `MIS_DE_COTE`,
  `OPERATION_ECARTEE` à la même séquence, cycle suivant : envoi repris, opérations suivantes acceptées, blocage levé.
- Faux serveur (`coeur/fixtures/faux_serveur.ts`) et `dto_synchro.json` mis à jour avec le nouveau type, identique au DTO du back.
- Écran : encadré visible si bloqué ; bouton seulement avec `caisse:superviser` ; confirmation puis appel du pont.

## Terminé quand

Back : `npx tsc --noEmit`, tests du module synchro et anomalies (`npx jest src/pharmacie`). Desktop : `npx vitest run` et
`npx tsc --noEmit` dans `front_medconnect/desktop`. Front : `npx vitest run <tests touchés>`, `npx tsc --noEmit`,
`npx eslint <fichiers touchés>` dans `front_medconnect`.
