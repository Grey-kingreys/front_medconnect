"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Sparkles, User, Store, Building2 } from "lucide-react";

const allPlans = {
  patients: [
    {
      name: "Gratuit",
      price: "0",
      period: "pour toujours",
      description: "L'essentiel pour gérer votre santé au quotidien.",
      features: [
        "Bouton SOS Urgence (Gratuit)",
        "Localisation structures & pharmacies",
        "Pharmacies & hôpitaux de garde",
        "Assistant IA (3 consultations/mois)",
        "Stock pharmacies (3 plus proches)",
        "Dossier médical (Lecture seule)",
      ],
      cta: "Commencer gratuitement",
      popular: false,
    },
    {
      name: "Premium",
      price: "50 000",
      period: "/ mois",
      description: "Pour une gestion complète et des fonctionnalités avancées.",
      features: [
        "Tout du plan Gratuit",
        "Assistant IA illimité",
        "Stock de toutes les pharmacies",
        "Réservation / Précommande",
        "Dossier médical complet + partage",
        "Comparaison de prix en temps réel",
        "Historique complet des diagnostics",
      ],
      cta: "Passer au Premium",
      popular: true,
    },
  ],
  pharmacies: [
    {
      name: "Free",
      price: "0",
      period: "pour toujours",
      description: "Visibilité de base pour votre officine.",
      features: [
        "Profil basique sur la plateforme",
        "Visible dans la localisation",
        "Réception des demandes clients",
        "Affichage du stock (10 produits max)",
        "Mise à jour stock (1 fois/jour)",
      ],
      cta: "Inscrire ma pharmacie",
      popular: false,
    },
    {
      name: "Premium",
      price: "100 000",
      period: "/ mois",
      description: "Maximisez vos ventes et votre visibilité locale.",
      features: [
        "Tout du plan Free + Badge vérifié",
        "Mise en avant sur la carte",
        "Affichage stock illimité",
        "Mise à jour en temps réel",
        "Réservation / Précommande activée",
        "Alertes rupture de stock",
        "Statistiques et rapports de vente",
      ],
      cta: "Devenir Premium",
      popular: true,
    },
  ],
  hopitaux: [
    {
      name: "Free",
      price: "0",
      period: "pour toujours",
      description: "Découvrez la puissance de MedConnecte.",
      features: [
        "Jusqu'à 2 comptes médecins",
        "Toutes les fonctionnalités incluses",
        "Dossiers médicaux numériques",
        "Gestion des gardes en temps réel",
        "Réception des SOS localisés",
        "Tableau de bord & statistiques",
      ],
      cta: "Essayer gratuitement",
      popular: false,
    },
    {
      name: "Pro",
      price: "100 000",
      period: "/ mois",
      description: "Idéal pour les cliniques et cabinets privés.",
      features: [
        "Jusqu'à 10 comptes médecins",
        "Toutes les fonctionnalités incluses",
        "Dossiers médicaux numériques",
        "Gestion des gardes en temps réel",
        "Réception des SOS localisés",
        "Coordination inter-services",
      ],
      cta: "Choisir Pro",
      popular: true,
    },
    {
      name: "Platinium",
      price: "800 000",
      period: "/ mois",
      description: "Pour les structures hospitalières moyennes.",
      features: [
        "Jusqu'à 100 comptes médecins",
        "Toutes les fonctionnalités incluses",
        "Support prioritaire 24/7",
        "Formation du personnel incluse",
        "Gestion multi-services avancée",
        "Export de données illimité",
      ],
      cta: "Choisir Platinium",
      popular: false,
    },
    {
      name: "Diamant",
      price: "1 500 000",
      period: "/ mois",
      description: "Pour les grands centres hospitaliers (CHU).",
      features: [
        "Médecins illimités",
        "Toutes les fonctionnalités incluses",
        "Intégration SIH sur mesure",
        "Chargé de compte dédié",
        "Serveur haute disponibilité",
        "Statistiques avancées régionales",
      ],
      cta: "Contactez-nous",
      popular: false,
    },
  ],
};

type Plan = typeof allPlans.patients[0];

function PricingCard({
  plan,
  index,
  isVisible,
}: {
  plan: Plan;
  index: number;
  isVisible: boolean;
}) {
  return (
    <div
      className={`relative h-full transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        } ${plan.popular ? "lg:scale-105 z-10" : "z-0"}`}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      {/* Popular badge */}
      {plan.popular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold text-on-action bg-action">
            <Sparkles className="w-3.5 h-3.5" />
            Le plus recommandé
          </span>
        </div>
      )}

      <div
        className={`relative h-full flex flex-col p-8 rounded-3xl transition-colors duration-300 ${plan.popular
            ? "bg-action-soft border-2 border-action"
            : "bg-surface border border-bordure hover:border-action"
          }`}
      >
        {/* Plan name */}
        <div className="mb-6">
          <h3
            className="text-xl font-bold text-texte mb-2"
          >
            {plan.name}
          </h3>
          <p className="text-sm text-texte-discret line-clamp-2">{plan.description}</p>
        </div>

        {/* Price */}
        <div className="mb-8">
          <div className="flex items-baseline gap-1">
            <span
              className="text-4xl font-extrabold text-texte"
            >
              {plan.price}
            </span>
            <span className="text-sm font-medium text-texte-discret">GNF</span>
          </div>
          <p className="text-xs text-texte-discret mt-1">{plan.period}</p>
        </div>

        {/* Features */}
        <ul className="space-y-3 mb-8 flex-grow">
          {plan.features.map((feature, i) => (
            <li key={i} className="flex items-start gap-3">
              <div
                className={`flex-shrink-0 w-5 h-5 rounded-full bg-action flex items-center justify-center mt-0.5`}
              >
                <Check className="w-3 h-3 text-on-action" strokeWidth={3} />
              </div>
              <span className="text-sm text-texte leading-tight">{feature}</span>
            </li>
          ))}
        </ul>

        {/* CTA */}
        <a
          href="#cta"
          className={`block w-full py-4 rounded-2xl text-center text-sm font-bold transition-colors duration-300 ${plan.popular
              ? "bg-action text-on-action hover:bg-action-hover"
              : "bg-surface border border-bordure text-texte hover:bg-surface-alt"
            }`}
        >
          {plan.cta}
        </a>
      </div>
    </div>
  );
}

const tabs = [
  { id: "patients", label: "Patients", icon: User },
  { id: "pharmacies", label: "Pharmacies", icon: Store },
  { id: "hopitaux", label: "Hôpitaux", icon: Building2 },
] as const;

type TabId = (typeof tabs)[number]["id"];

export default function PricingSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("patients");

  /**
   * Navigation clavier du motif « tabs » (flèches, Début, Fin) attendue par
   * les lecteurs d'écran : les onglets ne sont pas atteignables au Tab
   * individuellement, seul l'onglet actif l'est.
   */
  function onTablistKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((t) => t.id === activeTab);
    let cible: number | null = null;

    if (event.key === "ArrowRight") cible = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") cible = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") cible = 0;
    else if (event.key === "End") cible = tabs.length - 1;
    if (cible === null) return;

    event.preventDefault();
    setActiveTab(tabs[cible].id);
    tablistRef.current
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [cible]?.focus();
  }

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
      id="pricing"
      className="relative section-padding overflow-hidden bg-surface-alt"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div
          className={`text-center max-w-3xl mx-auto mb-12 transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`}
        >
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-texte-action bg-action-soft border border-bordure mb-6">
            Tarifs Transparent
          </span>
          <h2
            className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-6"
          >
            <span className="text-texte">Un plan pour </span>
            <span className="text-texte-action">chaque acteur</span>
          </h2>
          <p className="text-lg text-texte-discret">
            Accédez aux meilleurs outils de santé en Guinée. Commencez gratuitement,
            évoluez sans limites.
          </p>
        </div>

        {/* Tab Switcher */}
        <div
          className={`flex justify-center mb-16 transition-all duration-700 delay-200 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`}
        >
          <div
            ref={tablistRef}
            role="tablist"
            aria-label="Type d'utilisateur"
            onKeyDown={onTablistKeyDown}
            className="inline-flex p-1.5 bg-surface rounded-2xl border border-bordure"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`pricing-tab-${tab.id}`}
                aria-controls={`pricing-panel-${tab.id}`}
                aria-selected={activeTab === tab.id}
                tabIndex={activeTab === tab.id ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-colors duration-300 ${activeTab === tab.id
                    ? "bg-action text-on-action"
                    : "text-texte-discret hover:text-texte hover:bg-surface-alt"
                  }`}
              >
                <tab.icon className="w-4 h-4" aria-hidden="true" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Plans Grid : les trois grilles sont rendues dans le HTML initial et
            basculées par l'attribut `hidden` : en rendu conditionnel React, seul
            l'onglet Patients existait dans la page, les tarifs Pharmacies et
            Hôpitaux n'étaient donc ni indexés ni accessibles sans JavaScript.
            ⚠️ `hidden` doit rester sur un conteneur SANS classe d'affichage
            (`grid`, `flex`…), qui l'emporterait sur `display: none`. */}
        {tabs.map((tab) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={`pricing-panel-${tab.id}`}
            aria-labelledby={`pricing-tab-${tab.id}`}
            hidden={activeTab !== tab.id}
          >
            <div
              className={`grid gap-8 items-stretch ${tab.id === "hopitaux"
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                  : "grid-cols-1 sm:grid-cols-2 max-w-4xl mx-auto"
                }`}
            >
              {allPlans[tab.id].map((plan, index) => (
                <PricingCard
                  key={`${tab.id}-${index}`}
                  plan={plan}
                  index={index}
                  isVisible={isVisible}
                />
              ))}
            </div>
          </div>
        ))}

        {/* Footer info */}
        <p className={`text-center mt-12 text-sm text-texte-discret transition-all duration-700 delay-500 ${isVisible ? "opacity-100" : "opacity-0"
          }`}>
          * Tous les prix sont hors taxes. Le bouton SOS reste gratuit pour tous les patients.
        </p>
      </div>
    </section>
  );
}
