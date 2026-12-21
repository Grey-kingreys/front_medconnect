"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState } from "react";
import { ArrowRight, Download, Share, Plus, X, Check } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * CTA d'installation de la PWA.
 *
 * Deux parcours, car iOS/Safari n'implémente pas `beforeinstallprompt` et
 * n'autorise aucune invite programmatique : on y explique le geste manuel
 * (Partager → Sur l'écran d'accueil) dans une modale.
 *
 * ⚠️ `beforeinstallprompt` n'est émis par Chrome/Edge que si un service worker
 * avec gestionnaire `fetch` est actif, cf. `public/sw.js`.
 */
export default function InstallAppButton() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [estInstallee, setEstInstallee] = useState(false);
  const [estIOS, setEstIOS] = useState(false);
  const [modaleIOS, setModaleIOS] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setEstInstallee(true);
      return;
    }

    // iPad récent : le user agent annonce « Macintosh », d'où le test tactile.
    const ua = window.navigator.userAgent;
    setEstIOS(
      /iPad|iPhone|iPod/.test(ua) ||
        (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
    );

    const surPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const surInstallation = () => {
      setEstInstallee(true);
      setPromptEvent(null);
    };

    window.addEventListener("beforeinstallprompt", surPrompt);
    window.addEventListener("appinstalled", surInstallation);
    return () => {
      window.removeEventListener("beforeinstallprompt", surPrompt);
      window.removeEventListener("appinstalled", surInstallation);
    };
  }, []);

  async function installer() {
    if (estIOS || !promptEvent) {
      setModaleIOS(true);
      return;
    }
    await promptEvent.prompt();
    await promptEvent.userChoice;
    setPromptEvent(null);
  }

  if (estInstallee) {
    return (
      <div className="inline-flex items-center justify-center gap-3 px-10 py-5 text-lg font-semibold text-texte bg-surface-alt border border-bordure rounded-2xl">
        <Check className="w-5 h-5" aria-hidden="true" />
        <span>Application déjà installée</span>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={installer}
        id="cta-download"
        className="group relative inline-flex items-center justify-center gap-3 px-10 py-5 text-lg font-semibold bg-action text-on-action hover:bg-action-hover rounded-2xl overflow-hidden transition-colors"
      >
        <Download className="relative w-5 h-5" aria-hidden="true" />
        <span className="relative">Installer MedConnecte</span>
        <ArrowRight className="relative w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" aria-hidden="true" />
      </button>

      {modaleIOS && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titre-install-ios"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-texte/50"
          onClick={() => setModaleIOS(false)}
        >
          <div
            className="relative w-full max-w-md p-6 rounded-3xl bg-surface border border-bordure shadow-sm text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModaleIOS(false)}
              aria-label="Fermer"
              className="absolute top-4 right-4 p-1 rounded-lg text-texte-discret hover:text-texte hover:bg-surface-alt transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <h2
              id="titre-install-ios"
              className="text-xl font-bold text-texte mb-2 pr-8"
            >
              Installer MedConnecte
            </h2>
            <p className="text-sm text-texte-discret mb-6">
              {estIOS
                ? "Sur iPhone et iPad, l'installation se fait depuis le menu de partage de Safari :"
                : "Votre navigateur ne propose pas l'installation automatique. Depuis son menu, choisissez « Installer l'application » ou « Ajouter à l'écran d'accueil »."}
            </p>

            {estIOS && (
              <ol className="space-y-4 mb-2">
                <li className="flex items-start gap-3">
                  <Share className="w-5 h-5 mt-0.5 flex-shrink-0 text-texte-action" aria-hidden="true" />
                  <span className="text-sm text-texte">
                    Appuyez sur <strong>Partager</strong> dans la barre de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Plus className="w-5 h-5 mt-0.5 flex-shrink-0 text-texte-action" aria-hidden="true" />
                  <span className="text-sm text-texte">
                    Choisissez <strong>Sur l&apos;écran d&apos;accueil</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 mt-0.5 flex-shrink-0 text-texte-action" aria-hidden="true" />
                  <span className="text-sm text-texte">
                    Confirmez avec <strong>Ajouter</strong>.
                  </span>
                </li>
              </ol>
            )}
          </div>
        </div>
      )}
    </>
  );
}
