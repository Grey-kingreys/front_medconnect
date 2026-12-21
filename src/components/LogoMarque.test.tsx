import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LogoMarque } from "./LogoMarque";

vi.mock("next/image", () => ({
  default: ({ priority, alt, ...props }: { priority?: boolean } & React.ImgHTMLAttributes<HTMLImageElement>) => {
    void priority;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt} {...props} />;
  },
}));

afterEach(cleanup);

const sources = (c: HTMLElement) => [...c.querySelectorAll("img")].map((i) => i.getAttribute("src"));

describe("LogoMarque", () => {
  it("emploie uniquement les fichiers officiels, couleur et blanc selon le mode", () => {
    const { container } = render(<LogoMarque largeur={32} />);
    expect(sources(container)).toEqual(["/images/marque/mc_symbole.png", "/images/marque/mc_symbole_blanc.png"]);
  });

  it("variante verticale", () => {
    const { container } = render(<LogoMarque variante="vertical" largeur={160} />);
    expect(sources(container)).toEqual(["/images/marque/mc_vertical.png", "/images/marque/mc_vertical_blanc.png"]);
  });

  it("fond foncé fixe : blanc seul ; fond clair fixe : couleur seule", () => {
    expect(sources(render(<LogoMarque sur="fonce" largeur={32} />).container)).toEqual(["/images/marque/mc_symbole_blanc.png"]);
    cleanup();
    expect(sources(render(<LogoMarque sur="clair" largeur={32} />).container)).toEqual(["/images/marque/mc_symbole.png"]);
  });

  it("garde le rapport de l'image et un alt juste", () => {
    const { container } = render(<LogoMarque sur="clair" largeur={63} alt="" />);
    const img = container.querySelector("img")!;
    expect(img.getAttribute("width")).toBe("63");
    expect(img.getAttribute("height")).toBe("66");
    expect(img.getAttribute("alt")).toBe("");
    expect(render(<LogoMarque sur="clair" largeur={32} />).container.querySelector("img")!.getAttribute("alt")).toBe("MedConnecte");
  });

  it("refuse en dessous de 140 px la variante verticale", () => {
    expect(() => render(<LogoMarque variante="vertical" largeur={100} />)).toThrow();
  });
});
