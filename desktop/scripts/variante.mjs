// Variantes de l'installateur : local (tests du porteur), dev (serveur de développement) et prod (officines).
// Elles s'installent ensemble sur le même PC : appId, nom, dossier de données, raccourcis, fichier de sortie et ports
// sont tous distincts. Choix par la variable VARIANTE (local, dev ou prod ; défaut : local).

/** Description de chaque variante (dossierDonnees : sous %APPDATA%, fixé dans main.ts, distinct du nom affiché). `portBase` : le serveur local essaie portBase, portBase+1, portBase+2. */
export const VARIANTES = {
  local: {
    nom: "local",
    apiUrl: "http://127.0.0.1:3101",
    appId: "com.medconnecte.caisse.local",
    nomPaquet: "medconnecte-caisse-local",
    nomProduit: "MedConnecte Caisse (local)",
    nomInstallateur: "MedConnecte Caisse Local",
    dossierDonnees: "MedConnecte Caisse Local",
    portBase: 47613,
    canalMaj: "local",
  },
  dev: {
    nom: "dev",
    apiUrl: "https://back-medconnect.onrender.com",
    appId: "com.medconnecte.caisse.dev",
    nomPaquet: "medconnecte-caisse-dev",
    nomProduit: "MedConnecte Caisse (dev)",
    nomInstallateur: "MedConnecte Caisse Dev",
    dossierDonnees: "MedConnecte Caisse Dev",
    portBase: 47623,
    canalMaj: "dev",
  },
  prod: {
    nom: "prod",
    apiUrl: "https://api.medconnecte.com",
    appId: "com.medconnecte.caisse",
    nomPaquet: "medconnecte-caisse",
    nomProduit: "MedConnecte Caisse",
    nomInstallateur: "MedConnecte Caisse",
    // Jamais « MedConnecte Caisse » : une ancienne base de test de ce dossier ne doit pas être reprise par la prod.
    dossierDonnees: "MedConnecte Caisse Prod",
    portBase: 47633,
    canalMaj: "latest",
  },
};

/** Les trois origines locales (page du serveur embarqué) qu'une variante peut utiliser : à mettre dans DESKTOP_ORIGINS de l'API. */
export function origines(variante) {
  return [0, 1, 2].map((i) => `http://127.0.0.1:${variante.portBase + i}`);
}

/**
 * Variante choisie par l'environnement (`env.VARIANTE`, défaut local). Valeur inconnue : erreur.
 * Pour local seulement, NEXT_PUBLIC_API_URL peut remplacer l'adresse (autre API locale) ; pour dev et prod, une adresse
 * différente de celle de la variante est refusée (on ne construit pas un installateur prod vers une autre API).
 */
export function lireVariante(env = process.env) {
  const nom = (env.VARIANTE ?? "").trim() || "local";
  const variante = VARIANTES[nom];
  if (!variante) throw new Error(`VARIANTE inconnue « ${nom} » : choisissez local, dev ou prod.`);
  const demandee = (env.NEXT_PUBLIC_API_URL ?? "").trim();
  if (demandee !== "" && demandee !== variante.apiUrl) {
    if (nom !== "local") {
      throw new Error(`NEXT_PUBLIC_API_URL (${demandee}) ne correspond pas à la variante ${nom} (${variante.apiUrl}). Retirez la variable.`);
    }
    return { ...variante, apiUrl: demandee };
  }
  return variante;
}
