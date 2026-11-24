// Construit un installateur complet pour une variante : `node scripts/dist.mjs local|dev|prod` (ou VARIANTE, défaut local).
// Enchaîne : front, processus principal, empaquetage, contrôle. Arrêt au premier échec.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lireVariante } from "./variante.mjs";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = { ...process.env };
if (process.argv[2]) env.VARIANTE = process.argv[2];
let variante;
try {
  variante = lireVariante(env);
} catch (erreur) {
  console.error(erreur instanceof Error ? erreur.message : String(erreur));
  process.exit(1);
}
env.VARIANTE = variante.nom;
env.NEXT_PUBLIC_API_URL = variante.apiUrl;
console.log(`Variante ${variante.nom} : ${variante.nomProduit}, API ${variante.apiUrl}.`);

for (const etape of ["construire:front", "construire", "empaqueter", "controler"]) {
  const r = spawnSync("npm", ["run", etape], { cwd: racine, stdio: "inherit", shell: true, env });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
