"use client";

import { useEffect, useRef, useState } from "react";
import {
  Heart,
  MapPin,
  Siren,
  Sparkles,
  Pill,
  Shield,
  ArrowRight,
} from "lucide-react";

const features = [
  {
    icon: Heart,
    title: "Carnet de Santé Numérique",
    description:
      "Centralisez votre dossier médical : ordonnances, résultats d'analyses, vaccinations et antécédents. Accessible hors-ligne après synchronisation.",
    badge: "Hors-ligne",
  },
  {
    icon: MapPin,
    title: "Géolocalisation Médicale",
    description:
      "Trouvez hôpitaux, cliniques et pharmacies à proximité sur une carte interactive. Filtrage par distance, type et horaires d'ouverture.",
    badge: "Temps réel",
  },
  {
    icon: Siren,
    danger: true,
    title: "Urgences & Assistance",
    description:
      "Bouton SOS accessible à tout moment, guides de premiers secours pré-téléchargés et chat IA pour orientation en cas d'urgence.",
    badge: "24/7",
  },
  {
    icon: Sparkles,
    title: "Orientation par IA",
    description:
      "Décrivez vos symptômes par texte ou vocal. Notre IA analyse et propose des pistes d'orientation avec des recommandations personnalisées.",
    badge: "IA avancée",
  },
  {
    icon: Pill,
    title: "Pharmacie en Ligne",
    description:
      "Recherchez des médicaments, vérifiez leur disponibilité dans les pharmacies partenaires et réservez vos préparations en un clic.",
    badge: "Partenaires",
  },
  {
    icon: Shield,
    title: "Sécurité Maximale",
    description:
      "Chiffrement SSL/TLS, authentification JWT, données médicales chiffrées au repos. Conformité RGPD avec droit à l'effacement.",
    badge: "RGPD",
  },
];

function FeatureCard({
  feature,
  index,
}: {
  feature: (typeof features)[0];
  index: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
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
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={cardRef}
      className={`group relative transition-all duration-700 ${
        isVisible
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-8"
      }`}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      <div className="relative h-full p-6 sm:p-8 rounded-3xl bg-surface border border-bordure hover:border-action transition-colors duration-300 overflow-hidden">
        {/* Icon */}
        <div className="relative mb-6">
          <div
            className={`inline-flex w-14 h-14 items-center justify-center rounded-2xl ${
              "danger" in feature ? "bg-danger-soft text-danger" : "bg-action-soft text-texte-action"
            }`}
          >
            <feature.icon className="w-7 h-7" />
          </div>
          {/* Badge */}
          <span className="absolute -top-1 left-16 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-texte-action bg-action-soft border border-bordure rounded-full">
            {feature.badge}
          </span>
        </div>

        {/* Content */}
        <h3
          className="text-xl font-bold text-texte mb-3"
        >
          {feature.title}
        </h3>
        <p className="text-texte-discret leading-relaxed text-sm">
          {feature.description}
        </p>

        {/* Learn more link */}
        <div className="mt-6 flex items-center gap-1.5 text-sm font-medium text-texte-action opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
          <span>En savoir plus</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </div>
  );
}

export default function FeaturesSection() {
  const headingRef = useRef<HTMLDivElement>(null);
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
    if (headingRef.current) observer.observe(headingRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="features"
      className="relative section-padding bg-surface-alt"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div
          ref={headingRef}
          className={`text-center max-w-3xl mx-auto mb-16 sm:mb-20 transition-all duration-700 ${
            isVisible
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-8"
          }`}
        >
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest text-texte-action bg-action-soft border border-bordure mb-6">
            Fonctionnalités
          </span>
          <h2
            className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-6"
          >
            <span className="text-texte">Tout pour votre </span>
            <span className="text-texte-action">santé</span>
            <span className="text-texte">, en un seul endroit</span>
          </h2>
          <p className="text-lg text-texte-discret leading-relaxed">
            MedConnecte réunit les outils essentiels pour gérer votre santé au
            quotidien, des situations d&apos;urgence aux consultations de routine.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {features.map((feature, index) => (
            <FeatureCard key={index} feature={feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
