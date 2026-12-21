"use client";

import { useEffect, useRef, useState } from "react";
import { Star, Quote } from "lucide-react";

const testimonials = [
  {
    name: "Aminata Diallo",
    role: "Mère de famille",
    location: "Dakar, Sénégal",
    avatar: "AD",
    rating: 5,
    text: "MedConnecte m'a sauvé la vie quand mon fils a fait une crise nocturne. Le bouton SOS et les guides de premiers secours m'ont permis de réagir vite en attendant l'ambulance.",
  },
  {
    name: "Dr. Ibrahima Koné",
    role: "Médecin généraliste",
    location: "Abidjan, Côte d'Ivoire",
    avatar: "IK",
    rating: 5,
    text: "Le carnet de santé numérique de mes patients me facilite énormément le travail. Je peux consulter l'historique complet en quelques secondes. Un outil révolutionnaire.",
  },
  {
    name: "Fatou Sow",
    role: "Étudiante en pharmacie",
    location: "Bamako, Mali",
    avatar: "FS",
    rating: 5,
    text: "La fonctionnalité de recherche en pharmacie est incroyable. Mes clients trouvent facilement leurs médicaments et vérifient la disponibilité avant de se déplacer.",
  },
  {
    name: "Moussa Traoré",
    role: "Entrepreneur",
    location: "Conakry, Guinée",
    avatar: "MT",
    rating: 4,
    text: "L'orientation IA m'a dirigé vers le bon spécialiste quand j'avais des douleurs persistantes. C'est rassurant d'avoir un premier avis même tard le soir.",
  },
  {
    name: "Awa Camara",
    role: "Infirmière",
    location: "Lomé, Togo",
    avatar: "AC",
    rating: 5,
    text: "L'accès hors-ligne au carnet de santé est un game-changer dans les zones rurales. Nos patients gardent leurs données même sans connexion internet.",
  },
  {
    name: "Ousmane Bah",
    role: "Père de famille",
    location: "Ouagadougou, Burkina Faso",
    avatar: "OB",
    rating: 5,
    text: "Grâce à la géolocalisation, j'ai trouvé une pharmacie de garde à 2h du matin pour mon enfant fiévreux. Simple, rapide et efficace.",
  },
];

function TestimonialCard({
  testimonial,
  index,
  isVisible,
}: {
  testimonial: (typeof testimonials)[0];
  index: number;
  isVisible: boolean;
}) {
  return (
    <div
      className={`group relative transition-all duration-700 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
      }`}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      <div className="relative h-full p-6 sm:p-8 rounded-3xl bg-surface border border-bordure hover:border-action transition-colors duration-300">
        {/* Quote icon */}
        <Quote className="w-8 h-8 text-texte-action mb-4" />

        {/* Stars */}
        <div className="flex gap-1 mb-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`w-4 h-4 ${
                i < testimonial.rating
                  ? "text-attention fill-attention"
                  : "text-bordure"
              }`}
            />
          ))}
        </div>

        {/* Text */}
        <p className="text-texte leading-relaxed mb-6 text-sm sm:text-base">
          &ldquo;{testimonial.text}&rdquo;
        </p>

        {/* Author */}
        <div className="flex items-center gap-3 pt-4 border-t border-bordure">
          <div
            className={`w-11 h-11 rounded-full bg-action flex items-center justify-center`}
          >
            <span className="text-sm font-bold text-on-action">
              {testimonial.avatar}
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold text-texte">
              {testimonial.name}
            </p>
            <p className="text-xs text-texte-discret">
              {testimonial.role} • {testimonial.location}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TestimonialsSection() {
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
      { threshold: 0.1 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="testimonials"
      className="relative section-padding bg-surface"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div
          className={`text-center max-w-3xl mx-auto mb-16 sm:mb-20 transition-all duration-700 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest text-texte-action bg-action-soft border border-bordure mb-6">
            Témoignages
          </span>
          <h2
            className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-6"
          >
            <span className="text-texte">Ils nous font </span>
            <span className="text-texte-action">confiance</span>
          </h2>
          <p className="text-lg text-texte-discret leading-relaxed">
            Des milliers d&apos;utilisateurs à travers l&apos;Afrique de l&apos;Ouest comptent
            sur MedConnecte pour leur santé au quotidien.
          </p>
        </div>

        {/* Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {testimonials.map((testimonial, index) => (
            <TestimonialCard
              key={index}
              testimonial={testimonial}
              index={index}
              isVisible={isVisible}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
