// Régénère les icônes d'application à partir du symbole officiel (charte, diapositive 23) :
// symbole seul, fond blanc, marge de 18 % de la largeur, sans contour ni ombre.
// Usage : node scripts/generer-icones.mjs
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const racine = join(import.meta.dirname, "..");
const symbole = join(racine, "public/images/marque/mc_symbole.png");
const MARGE = 0.18;

async function icone(taille) {
  const interieur = Math.round(taille * (1 - 2 * MARGE));
  const logo = await sharp(symbole)
    .resize(interieur, interieur, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .toBuffer();
  return sharp({ create: { width: taille, height: taille, channels: 4, background: "#ffffff" } })
    .composite([{ input: logo, gravity: "centre" }])
    .flatten({ background: "#ffffff" })
    .png()
    .toBuffer();
}

for (const [fichier, taille] of [
  ["public/icons/icon-192x192.png", 192],
  ["public/icons/icon-512x512.png", 512],
  ["public/icons/apple-touch-icon.png", 180],
]) {
  writeFileSync(join(racine, fichier), await icone(taille));
}

// favicon.ico : deux images PNG (16 et 32 px) dans un conteneur ICO
const tailles = [16, 32];
const images = await Promise.all(tailles.map(icone));
const entete = Buffer.alloc(6);
entete.writeUInt16LE(1, 2);
entete.writeUInt16LE(images.length, 4);
let decalage = 6 + 16 * images.length;
const entrees = images.map((png, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(tailles[i], 0);
  e.writeUInt8(tailles[i], 1);
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(png.length, 8);
  e.writeUInt32LE(decalage, 12);
  decalage += png.length;
  return e;
});
writeFileSync(join(racine, "src/app/favicon.ico"), Buffer.concat([entete, ...entrees, ...images]));
console.log("Icônes régénérées.");
