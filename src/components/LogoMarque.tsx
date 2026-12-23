import Image from "next/image";

// Logos officiels de la charte (public/images/marque/). Dimensions réelles des fichiers.
const FICHIERS = {
  symbole: { couleur: "/images/marque/mc_symbole.png", blanc: "/images/marque/mc_symbole_blanc.png", largeur: 633, hauteur: 659 },
  vertical: { couleur: "/images/marque/mc_vertical.png", blanc: "/images/marque/mc_vertical_blanc.png", largeur: 843, hauteur: 556 },
} as const;

// Largeur minimale de la variante verticale (charte : symbole seul en dessous de 140 px).
const LARGEUR_MIN_VERTICAL = 140;

interface LogoMarqueProps {
  variante?: "symbole" | "vertical";
  /** Largeur affichée en pixels ; la hauteur suit le rapport du fichier. */
  largeur: number;
  /** "auto" : couleur en mode clair, blanc en mode sombre ; "clair" ou "fonce" : fond fixe. */
  sur?: "auto" | "clair" | "fonce";
  /** "MedConnecte" par défaut ; "" quand le nom est écrit juste à côté. */
  alt?: string;
  className?: string;
  priority?: boolean;
}

export function LogoMarque({
  variante = "symbole",
  largeur,
  sur = "auto",
  alt = "MedConnecte",
  className = "",
  priority = false,
}: LogoMarqueProps) {
  if (variante === "vertical" && largeur < LARGEUR_MIN_VERTICAL) {
    throw new Error(`Le logo vertical exige au moins ${LARGEUR_MIN_VERTICAL} px de large : utiliser le symbole seul.`);
  }
  const f = FICHIERS[variante];
  const hauteur = Math.round((largeur * f.hauteur) / f.largeur);
  const image = (src: string, visibilite: string) => (
    <Image src={src} alt={alt} width={largeur} height={hauteur} priority={priority} className={`${visibilite} ${className}`.trim()} />
  );
  return (
    <>
      {sur !== "fonce" && image(f.couleur, sur === "auto" ? "dark:hidden" : "")}
      {sur !== "clair" && image(f.blanc, sur === "auto" ? "hidden dark:block" : "")}
    </>
  );
}
