"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Shield,
  MapPin,
  Smartphone,
  Activity,
  Stethoscope,
  Pill,
  Siren,
  Heart,
  Sparkles,
  LayoutDashboard,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

/* ── Icônes médicales décoratives en fond de la section (à plat) ── */
function FloatingElements() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <div className="absolute top-32 left-[10%] animate-float opacity-30">
        <Stethoscope className="w-8 h-8 text-texte-action" />
      </div>
      <div className="absolute top-48 right-[15%] animate-float-delayed opacity-25">
        <Pill className="w-7 h-7 text-texte-action" />
      </div>
      <div className="absolute top-64 left-[20%] animate-float-slow opacity-20">
        <Heart className="w-6 h-6 text-danger" />
      </div>
      <div className="absolute bottom-48 right-[25%] animate-float opacity-25">
        <Activity className="w-7 h-7 text-texte-action" />
      </div>
      <div className="absolute bottom-32 left-[8%] animate-float-delayed opacity-20">
        <Shield className="w-8 h-8 text-texte-action" />
      </div>
    </div>
  );
}

/* ── Maquette de téléphone avec aperçu de l'application ── */
function PhoneMockup() {
  return (
    <div className="relative w-[280px] sm:w-[320px] mx-auto">
      {/* Cadre du téléphone */}
      <div className="relative bg-surface-alt rounded-[3rem] p-3 shadow-sm border border-bordure">
        <div className="bg-surface rounded-[2.3rem] overflow-hidden">
          {/* Barre d'état */}
          <div className="flex justify-between items-center px-6 py-2 text-[10px] text-texte-discret">
            <span>9:41</span>
            <div className="w-20 h-5 bg-surface-alt rounded-full" />
            <div className="flex gap-1">
              <Activity className="w-3 h-3" />
              <span>100%</span>
            </div>
          </div>

          {/* Écran de l'application */}
          <div className="px-4 pb-6 space-y-4">
            <div className="flex items-center justify-between pt-2">
              <div>
                <p className="text-[10px] text-texte-discret">Bonjour</p>
                <p className="text-sm font-semibold text-texte">Momo</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-action flex items-center justify-center">
                <span className="text-xs font-bold text-on-action">M</span>
              </div>
            </div>

            {/* Bouton SOS */}
            <button className="w-full py-3 bg-danger-fond rounded-2xl flex items-center justify-center gap-2">
              <Siren className="w-5 h-5 text-on-action" />
              <span className="text-sm font-bold text-on-action tracking-wide">URGENCE SOS</span>
            </button>

            {/* Actions rapides */}
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { icon: Heart, label: "Carnet santé" },
                { icon: MapPin, label: "Carte médicale" },
                { icon: Sparkles, label: "Orientation IA" },
                { icon: Pill, label: "Pharmacie" },
              ].map((item, i) => (
                <div
                  key={i}
                  className="bg-action-soft border border-bordure rounded-2xl p-3 flex flex-col items-center gap-2"
                >
                  <item.icon className="w-5 h-5 text-texte-action" />
                  <span className="text-[11px] font-medium text-texte">{item.label}</span>
                </div>
              ))}
            </div>

            {/* Dernière consultation */}
            <div className="bg-surface-alt border border-bordure rounded-2xl p-3">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-texte-action" />
                <span className="text-xs font-medium text-texte">Dernière consultation</span>
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-xs font-semibold text-texte">Dr. Diallo</p>
                  <p className="text-[10px] text-texte-discret">Médecine générale</p>
                </div>
                <span className="text-[10px] text-texte-discret bg-surface px-2 py-1 rounded-full">28 Avr</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pastilles flottantes */}
      <div className="absolute -top-4 -right-4 bg-surface border border-bordure rounded-2xl px-3 py-2 flex items-center gap-2 animate-float shadow-sm">
        <div className="w-7 h-7 rounded-full bg-succes-soft flex items-center justify-center">
          <Shield className="w-4 h-4 text-succes-texte" />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-texte">Sécurisé</p>
          <p className="text-[8px] text-texte-discret">Chiffrement E2E</p>
        </div>
      </div>

      <div className="absolute -bottom-2 -left-6 bg-surface border border-bordure rounded-2xl px-3 py-2 flex items-center gap-2 animate-float-delayed shadow-sm">
        <div className="w-7 h-7 rounded-full bg-action-soft flex items-center justify-center">
          <Smartphone className="w-4 h-4 text-texte-action" />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-texte">Hors-ligne</p>
          <p className="text-[8px] text-texte-discret">Accès permanent</p>
        </div>
      </div>
    </div>
  );
}

/* ── Main Hero Section ── */
export default function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const { isAuthenticated } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const el = sectionRef.current;
    if (!el) return;
    el.classList.add("animate-fade-in");
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative min-h-screen flex items-center bg-surface overflow-hidden"
    >
      <FloatingElements />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 lg:py-20">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-20 items-center">
          {/* Left: Text Content */}
          <div className="text-center lg:text-left space-y-8">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-bordure bg-action-soft text-texte-action text-sm font-medium animate-slide-up">
              <Sparkles className="w-4 h-4" />
              <span>Propulsé par l&apos;Intelligence Artificielle</span>
            </div>

            {/* Heading */}
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold leading-[1.1] tracking-tight animate-slide-up animate-delay-100"
            >
              <span className="text-texte">Votre santé,</span>
              <br />
              <span className="text-texte-action">connectée</span>
              <br />
              <span className="text-texte">et protégée</span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg sm:text-xl text-texte-discret max-w-lg mx-auto lg:mx-0 leading-relaxed animate-slide-up animate-delay-200">
              Carnet de santé numérique, géolocalisation médicale, assistance
              d&apos;urgence et orientation IA tout ce dont vous avez besoin, dans
              votre poche.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start animate-slide-up animate-delay-300">
              {mounted && isAuthenticated ? (
                <a
                  href="/dashboard"
                  id="hero-cta-primary"
                  className="group inline-flex items-center justify-center gap-2 px-8 py-4 text-base font-semibold bg-action text-on-action hover:bg-action-hover rounded-2xl transition-colors duration-300"
                >
                  <LayoutDashboard className="w-5 h-5" />
                  <span>Accéder à mon espace</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
                </a>
              ) : (
                <a
                  href="/auth/register"
                  id="hero-cta-primary"
                  className="group inline-flex items-center justify-center gap-2 px-8 py-4 text-base font-semibold bg-action text-on-action hover:bg-action-hover rounded-2xl transition-colors duration-300"
                >
                  <span>Commencer gratuitement</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
                </a>
              )}

              <a
                href="#features"
                id="hero-cta-secondary"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 text-base font-medium text-texte border border-bordure rounded-2xl hover:bg-surface-alt transition-colors duration-300"
              >
                Découvrir les fonctionnalités
              </a>
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap items-center gap-6 justify-center lg:justify-start pt-4 animate-slide-up animate-delay-400">
              {[
                { icon: Shield, text: "Données chiffrées" },
                { icon: Smartphone, text: "PWA installable" },
                { icon: Activity, text: "Mode hors-ligne" },
              ].map((badge, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 text-sm text-texte-discret"
                >
                  <badge.icon className="w-4 h-4 text-texte-action" />
                  <span>{badge.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Phone Mockup */}
          <div className="hidden lg:flex justify-center animate-slide-in-right animate-delay-300">
            <PhoneMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
