# MedConnecte Caisse (desktop)

Application Electron qui affiche le site web de MedConnecte. Aucune compilation native n'est nécessaire (`better-sqlite3-multiple-ciphers` 13.1.1, SQLCipher, fournit son binaire Node-API).

Installation à froid, depuis ce dossier :

```
npm ci
npm run preparer
```

`npm ci` n'exécute aucun script d'installation (`.npmrc`, `ignore-scripts=true`) : `npm run preparer` télécharge le binaire d'Electron.

## Développement

`NEXT_PUBLIC_API_URL=<adresse de l'API> npm run construire:front`, puis `NEXT_PUBLIC_API_URL=<adresse de l'API> npm run demarrer`. La même variable est figée dans le processus principal par `npm run construire` (synchronisation), jamais lue d'un fichier. `npm run demarrer` construit un fichier lisible (pas de bytecode).

La base du poste est `caisse.sqlite` dans le dossier de données de l'application (`%APPDATA%/MedConnecte Caisse Prod`, `... Dev` ou `... Local` selon la variante du paquet ; en développement, `%APPDATA%/MedConnecte Caisse`), à côté de `appareil.json` (identifiant du poste). Une base illisible n'est jamais supprimée : elle est renommée en `caisse-illisible-<date>.sqlite` si le vendeur choisit de repartir d'une base vide.

## Produire l'installateur (`.exe`)

Trois variantes, installables en même temps sur le même PC (`npm run dist:local`, `dist:dev`, `dist:prod` ; `npm run dist` = variable `VARIANTE`, défaut `local`) :

| Variante | API figée | Nom (Applications installées, raccourcis, données) | Installateur dans `sortie/` | Ports du serveur local |
|---|---|---|---|---|
| `local` | `http://127.0.0.1:3101` (autre API locale : `NEXT_PUBLIC_API_URL`) | MedConnecte Caisse (local) | `MedConnecte Caisse Local Setup <version>.exe` | 47613 à 47615 |
| `dev` | `https://back-medconnect.onrender.com` | MedConnecte Caisse (dev) | `MedConnecte Caisse Dev Setup <version>.exe` | 47623 à 47625 |
| `prod` | `https://api.medconnecte.com` | MedConnecte Caisse | `MedConnecte Caisse Setup <version>.exe` | 47633 à 47635 |

Chaque variante a son `appId`, son dossier de données (`%APPDATA%/MedConnecte Caisse Local|Dev|Prod`, fixé dans `electron/main.ts` ; jamais l'ancien `MedConnecte Caisse` ; base SQLite jamais partagée), ses ports et son canal de mise à jour (`latest.yml` pour prod, `dev.yml`, `local.yml`). Le choix et les valeurs sont dans `scripts/variante.mjs`. `controler-sortie.mjs` vérifie l'adresse d'API de la variante et, pour `prod`, l'absence de toute trace des autres. Garde-fou : l'adresse d'API est enregistrée dans la base du poste à la première ouverture (`coeur/environnement.ts`) ; une base qui porte une autre adresse n'est jamais synchronisée, un message en français s'affiche et l'application s'arrête. L'API doit autoriser les trois origines de la variante dans `DESKTOP_ORIGINS` (liste ci-dessus : `http://127.0.0.1:<port>`).

Le fichier sort dans `desktop/sortie/` (nom du tableau ci-dessus) (assistant d'installation en français : accueil, conditions d'utilisation `build/conditions-utilisation.txt`, installation pour moi seulement ou pour tous les utilisateurs avec élévation, choix du dossier, raccourcis, cases « Lancer MedConnecte Caisse » puis « Créer un raccourci sur le bureau » (cochée par défaut, `build/installer.nsh` ; la désinstallation retire ce raccourci) ; non signé). Les données du poste sont conservées à la désinstallation (`deleteAppDataOnUninstall: false`). `npm run dist` enchaîne : construction du front, du processus principal (bytecode), empaquetage, puis `scripts/controler-sortie.mjs` (code 1 au moindre problème).

- **`NEXT_PUBLIC_API_URL`** (variante `local` seulement ; ignorée sinon, refusée si elle diffère) : adresse de l'API que la caisse appellera, figée à la construction (`https://` en production, `http://127.0.0.1:<port>` ou `http://localhost:<port>` seulement pour le développement). Elle est affichée, adresse seule, dans la page « Ce poste » du programme installé. Pour l'API locale de développement : `http://127.0.0.1:3101`. Elle doit être autorisée côté API par `DESKTOP_ORIGINS`.
- **`MC_MAJ_URL`** (facultative) : dossier de mises à jour (`https://`, ou `http://127.0.0.1` pour une preuve sur ce poste). Absente : aucune vérification, aucune erreur à l'écran, la page « Ce poste » annonce des mises à jour manuelles. Présente : l'empaquetage produit aussi `latest.yml`, à déposer avec le nouvel installateur.
- **`MC_VERSION_PAQUET`** (facultative, `1.2.3`) : remplace la version du paquet sans toucher à `package.json` (preuve de mise à jour).
- Options de `npm run empaqueter -- <options>` transmises à electron-builder (`--dir` : dossier seul, `-c.directories.output=<dossier>`).

Une mise à jour ne s'installe qu'à la fermeture du programme ou sur demande, jamais avec une caisse ouverte ni des ventes pas encore envoyées.

La notice pour l'officine est `NOTICE-INSTALLATION.md`.

## Base chiffrée (Q12)

La base `caisse.sqlite` est chiffrée (SQLCipher, AES-256) contre le vol du PC. La clé (32 octets aléatoires) est créée au premier démarrage, protégée par Electron `safeStorage` (DPAPI Windows, liée à la session Windows) et rangée chiffrée dans `cle-base.bin` (dossier des données). Elle n'est jamais en clair sur le disque ni dans le journal. Sans coffre disponible, la caisse refuse de démarrer (pas de repli en clair).

- **Poste déjà installé avec une base en clair** : au démarrage, elle est chiffrée automatiquement (copie de sauvegarde dans `sauvegarde-avant-chiffrement`, copie chiffrée contrôlée table par table, remplacement, puis suppression de la sauvegarde). En cas d'échec, la base d'origine et la sauvegarde restent. Le `journal.log` l'indique.
- **Changer de compte Windows ou réinstaller Windows rend la base illisible** (la clé n'est plus déchiffrable). C'est accepté : le serveur garde la vérité après synchronisation. **Ce qui n'a pas encore été synchronisé serait perdu.** La caisse affiche alors un message clair ; pour repartir, supprimer `cle-base.bin` et `caisse.sqlite*` (après avoir déplacé l'ancienne base), puis relancer.
- Une copie de la base ne s'ouvre pas sans la clé : pour le support, utiliser la session Windows du poste.

## Support : fichiers du poste

- **Ne jamais copier `caisse.sqlite` seul.** La base est en mode WAL : ses ventes récentes peuvent être dans `caisse.sqlite-wal`, et un `-wal` d'une autre base rejoué sur ce fichier le corrompt. Déplacer les trois fichiers ensemble (`caisse.sqlite`, `-wal`, `-shm`, programme fermé), ou faire une copie cohérente avec `db.backup()` (la copie obtenue est une base chiffrée, lisible seulement avec la clé du poste).
- Si `appareil.json` et la base ne donnent pas le même identifiant, la caisse refuse de démarrer (« Les données de ce poste ne correspondent pas à son identifiant ») et ne modifie rien. Cause probable : base remplacée à la main.
- `journal.log` (dossier de données) garde les événements de démarrage, sans jeton ni vente.
- **Changement de pharmacie (T2)** : un poste peut passer d'une pharmacie à une autre, sans rien supprimer. Quand un compte d'une autre pharmacie (droit `caisse:utiliser`) se connecte en ligne, la caisse l'annonce, s'arrête, écrit `bascule-pharmacie.json` et redémarre. Au démarrage, avant d'ouvrir la base, elle range les trois fichiers actifs dans `pharmacies/<identifiant de la pharmacie>/` (`caisse.sqlite`, `-wal`, `-shm`), puis ramène ceux de la pharmacie du compte s'ils existent (sinon départ à vide). `cle-base.bin`, `appareil.json` et `journal.log` restent communs. Les opérations pas encore envoyées de l'autre pharmacie restent dans sa base rangée et partent à la prochaine connexion d'un de ses comptes sur ce poste. Hors ligne, rien ne bascule : le bandeau demande de se connecter à internet. En cas de coupure au milieu, la reprise est automatique au démarrage suivant (le marqueur garde l'étape) ; si un emplacement est déjà occupé, la caisse s'arrête avec un message et le `journal.log` le dit, sans rien écraser. Support : ne jamais supprimer `pharmacies/` ni `bascule-pharmacie.json` à la main.
- **Opération bloquée à l'envoi (T3, révise D754)** : quand le serveur refuse une opération par son format (400, 413) ou répond un résultat inconnu, le poste coupe le lot en deux jusqu'à isoler l'opération seule en cause. Elle reste `A_ENVOYER` et arrête les envois ; la page « Ce poste » l'annonce (type et heure, jamais son contenu). Le titulaire (`caisse:superviser`) peut la **mettre de côté** : l'opération n'est jamais supprimée, elle reste dans la table `evenements` de la base du poste avec le statut `MIS_DE_COTE` (jamais renvoyée, jamais purgée, elle ne retient pas une mise à jour), et une opération `OPERATION_ECARTEE` reprend **la même séquence**, au statut `A_ENVOYER`. Le serveur l'applique : il avance la séquence du poste et crée l'anomalie « Opération du poste mise de côté » pour le titulaire, avec le type, le motif (`400`, `413`, `STATUT_INCONNU`) et, pour une vente, son seul total. Support : pour retrouver une opération mise de côté, lire la base du poste (`SELECT * FROM evenements WHERE statut = 'MIS_DE_COTE'`, avec la clé du poste) ; son contenu complet y est intact.
- **Mises à jour non signées** : seule l'empreinte `sha512` lue dans `latest.yml` protège le téléchargement. L'hébergement des mises à jour doit donc être sûr (`https`, accès en écriture réservé).

## Protection du code (D759) : ce qui est fait, ce qui reste lisible

Aucune protection n'est totale pour un programme installé chez l'utilisateur.

- Aucun secret, aucun fichier `.env*`, aucune carte de source (`.map`), aucun chemin du poste de build : contrôlé par `scripts/controler-sortie.mjs`. Les fichiers `.env*` ne sont jamais une entrée de la construction du front (leurs variables sont neutralisées).
- Processus principal et cœur compilés en bytecode V8 (`bytenode`, compilé avec Electron lui-même) : le code n'est plus un texte JavaScript, mais les chaînes de caractères (messages, requêtes SQL, adresses) et les noms de fonctions restent visibles dans le fichier.
- Fusibles d'Electron : `RunAsNode`, `NODE_OPTIONS` et `--inspect` coupés, intégrité de l'asar, chargement depuis l'asar seulement, cookies chiffrés.
- **Reste lisible** : le serveur Next (`resources/dist-front/serveur`, JavaScript minifié du site) et le préchargement. Le placer dans une archive est refusé par Electron tant que l'intégrité de l'asar est activée. Le dossier est modifiable par l'utilisateur Windows (limite connue, D747).
