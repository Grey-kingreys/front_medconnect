// Adresse de l'API pour les scripts de construction : celle de la variante (VARIANTE, défaut local). Elle doit être en
// `https://`, ou en `http://` seulement pour 127.0.0.1 ou localhost (développement). Sinon la construction s'arrête (code 1).
import { lireVariante } from "./variante.mjs";

/** Vrai si l'adresse est en https, ou en http sur 127.0.0.1 ou localhost. */
export function adresseApiValide(adresse) {
  try {
    const url = new URL(adresse);
    return url.protocol === "https:" || (url.protocol === "http:" && (url.hostname === "127.0.0.1" || url.hostname === "localhost"));
  } catch {
    return false;
  }
}

/** Variante choisie et son adresse d'API ; arrête le script au moindre défaut. */
export function exigerVariante() {
  let variante;
  try {
    variante = lireVariante();
  } catch (erreur) {
    console.error(erreur instanceof Error ? erreur.message : String(erreur));
    process.exit(1);
  }
  if (!adresseApiValide(variante.apiUrl)) {
    console.error("L'adresse de l'API doit être en https://, ou en http:// seulement pour 127.0.0.1 ou localhost.");
    process.exit(1);
  }
  return variante;
}

export function exigerAdresseApi() {
  return exigerVariante().apiUrl;
}
