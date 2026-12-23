"use client";

import { useEffect, useRef, useState } from "react";
import { LogoMarque } from "@/components/LogoMarque";
import InstallAppButton from "./InstallAppButton";

export default function CTASection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} id="cta" className="relative py-24 sm:py-32 overflow-hidden bg-surface-alt">
      <div
        className={`relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
      >
        <div className="inline-flex mb-8">
          <div className="relative">
            <div className="w-20 h-20 rounded-3xl bg-white flex items-center justify-center border border-bordure overflow-hidden">
              <LogoMarque largeur={64} sur="clair" className="animate-pulse-glow" />
            </div>
          </div>
        </div>

        {/* Heading */}
        <h2
          className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-extrabold text-texte leading-tight tracking-tight mb-6"
        >
          Prenez soin de votre santé
          <br />
          <span className="text-texte-action">dès aujourd&apos;hui</span>
        </h2>

        <p className="text-lg sm:text-xl text-texte-discret max-w-2xl mx-auto leading-relaxed mb-10">
          Rejoignez des milliers d&apos;utilisateurs qui font confiance à MedConnecte
          pour leur santé. Gratuit, sécurisé et disponible hors-ligne.
        </p>

        {/* CTA Buttons.
            « Voir la démo » est retiré tant qu'aucune démo n'existe : le bouton
            pointait sur `#` et ne faisait rien. */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <InstallAppButton />
        </div>

        {/* Trust line */}
        <p className="text-sm text-texte-discret">
          ✓ Gratuit · ✓ Aucune carte requise · ✓ Installation en 10 secondes
        </p>
      </div>
    </section>
  );
}
