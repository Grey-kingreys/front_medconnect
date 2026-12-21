"use client";

import { useEffect, useState, useRef } from "react";
import { Heart, Home, ArrowLeft, Search, Stethoscope } from "lucide-react";
import { LogoMarque } from "@/components/LogoMarque";
import Link from "next/link";

/* ── ECG / Heartbeat Monitor Line ── */
function ECGMonitor() {
  const pathRef = useRef<SVGPathElement>(null);
  const [phase, setPhase] = useState<"beating" | "flatline">("beating");

  useEffect(() => {
    const timer = setTimeout(() => setPhase("flatline"), 3000);
    return () => clearTimeout(timer);
  }, []);

  // Heartbeat path: normal ECG waveform repeated
  const beatingPath =
    "M0,50 L30,50 L35,50 L38,20 L42,80 L46,35 L50,50 L80,50 L110,50 L115,50 L118,20 L122,80 L126,35 L130,50 L160,50 L190,50 L195,50 L198,20 L202,80 L206,35 L210,50 L240,50 L270,50 L275,50 L278,20 L282,80 L286,35 L290,50 L320,50 L350,50 L355,50 L358,20 L362,80 L366,35 L370,50 L400,50";

  // Flatline path
  const flatlinePath =
    "M0,50 L30,50 L35,50 L38,20 L42,80 L46,35 L50,50 L80,50 L110,50 L115,50 L118,25 L121,70 L124,40 L127,50 L160,50 L400,50";

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      {/* Monitor screen */}
      <div className="relative bg-surface-alt border border-bordure rounded-3xl p-6 sm:p-8 overflow-hidden shadow-sm">
        {/* Monitor header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div
              className={`w-2.5 h-2.5 rounded-full ${phase === "beating"
                  ? "bg-succes animate-pulse"
                  : "bg-danger"
                }`}
            />
            <span className="text-xs font-mono uppercase tracking-widest text-texte-discret">
              {phase === "beating" ? "Recherche en cours..." : "Signal perdu"}
            </span>
          </div>
          <span className="text-xs font-mono text-texte-discret">
            MedConnecte Monitor v4.0.4
          </span>
        </div>

        {/* ECG Line */}
        <div className="relative h-24 sm:h-32">
          <svg
            viewBox="0 0 400 100"
            className="w-full h-full"
            preserveAspectRatio="none"
          >
            {/* Grid lines */}
            <defs>
              <pattern
                id="ecg-grid"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="var(--mc-bordure)"
                  strokeWidth="0.5"
                />
              </pattern>
            </defs>
            <rect width="400" height="100" fill="url(#ecg-grid)" />

            {/* ECG path */}
            <path
              ref={pathRef}
              d={phase === "beating" ? beatingPath : flatlinePath}
              fill="none"
              stroke={phase === "beating" ? "var(--mc-succes)" : "var(--mc-danger)"}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-1000"
              style={{
                strokeDasharray: 1200,
                strokeDashoffset: 0,
                animation:
                  phase === "beating"
                    ? "ecg-draw 2s linear infinite"
                    : "ecg-draw-once 1.5s ease-out forwards",
              }}
            />
          </svg>

          {/* Scanning line */}
          <div
            className={`absolute top-0 bottom-0 w-px ${phase === "beating" ? "bg-succes-soft" : "bg-danger-soft"
              }`}
            style={{
              animation: "ecg-scan 2s linear infinite",
            }}
          />
        </div>

        {/* Monitor footer */}
        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className="text-[10px] font-mono uppercase text-texte-discret">
                BPM
              </p>
              <p
                className={`text-lg font-bold font-mono ${phase === "beating"
                    ? "text-succes-texte"
                    : "text-danger"
                  }`}
              >
                {phase === "beating" ? "72" : "-"}
              </p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-mono uppercase text-texte-discret">
                SpO2
              </p>
              <p
                className={`text-lg font-bold font-mono ${phase === "beating"
                    ? "text-texte-action"
                    : "text-danger"
                  }`}
              >
                {phase === "beating" ? "98%" : "-"}
              </p>
            </div>
          </div>

          {/* Status */}
          <div
            className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${phase === "beating"
                ? "bg-succes-soft text-succes-texte border border-succes/30"
                : "bg-danger-soft text-danger border border-danger/30 animate-pulse"
              }`}
          >
            {phase === "beating" ? "Connexion..." : "Page introuvable"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Floating Particles ── */
function FloatingParticles() {
  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      {/* Floating crosses */}
      {[...Array(6)].map((_, i) => (
        <div
          key={i}
          className="absolute animate-float opacity-[0.04]"
          style={{
            top: `${15 + i * 15}%`,
            left: `${10 + ((i * 17) % 80)}%`,
            animationDelay: `${i * 0.8}s`,
            animationDuration: `${5 + i * 1.2}s`,
          }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-texte-action"
          >
            <path d="M12 4v16M4 12h16" />
          </svg>
        </div>
      ))}
    </div>
  );
}

/* ── Main 404 Page ── */
export default function NotFound() {
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    // Show the main content after the ECG flatlines
    const timer = setTimeout(() => setShowContent(true), 3500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-surface overflow-hidden">
      <FloatingParticles />

      {/* Custom keyframes injected via style tag */}
      <style>{`
        @keyframes ecg-draw {
          0% { stroke-dashoffset: 1200; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes ecg-draw-once {
          0% { stroke-dashoffset: 1200; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes ecg-scan {
          0% { left: 0%; }
          100% { left: 100%; }
        }
        @keyframes glitch-1 {
          0%, 100% { clip-path: inset(20% 0 60% 0); transform: translate(-2px, 0); }
          25% { clip-path: inset(60% 0 10% 0); transform: translate(2px, 0); }
          50% { clip-path: inset(40% 0 30% 0); transform: translate(-1px, 0); }
          75% { clip-path: inset(10% 0 70% 0); transform: translate(1px, 0); }
        }
        @keyframes number-reveal {
          0% { opacity: 0; transform: scale(0.8) translateY(20px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes content-rise {
          0% { opacity: 0; transform: translateY(30px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* ECG Monitor */}
        <ECGMonitor />

        {/* 404 Number : appears after flatline */}
        <div
          className={`text-center mt-12 transition-all duration-1000 ${showContent ? "opacity-100" : "opacity-0"
            }`}
          style={{
            animation: showContent
              ? "number-reveal 0.8s ease-out forwards"
              : "none",
          }}
        >
          {/* Giant 404 */}
          <div className="relative inline-block">
            <h1
              className="text-[120px] sm:text-[160px] lg:text-[200px] font-black leading-none tracking-tighter select-none"
              style={{ color: "var(--mc-danger)" }}
            >
              404
            </h1>

            {/* Glitch layer */}
            <h1
              className="absolute inset-0 text-[120px] sm:text-[160px] lg:text-[200px] font-black leading-none tracking-tighter select-none opacity-20 pointer-events-none"
              style={{
                color: "var(--mc-danger)",
                animation: "glitch-1 3s ease-in-out infinite",
              }}
              aria-hidden="true"
            >
              404
            </h1>

            {/* Stethoscope icon overlay */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <Stethoscope className="w-12 h-12 sm:w-16 sm:h-16 text-texte " />
            </div>
          </div>
        </div>

        {/* Content : rises after 404 */}
        <div
          className={`text-center mt-6 space-y-6 transition-all duration-700 ${showContent ? "opacity-100" : "opacity-0"
            }`}
          style={{
            animation: showContent
              ? "content-rise 0.8s ease-out 0.3s forwards"
              : "none",
            opacity: showContent ? undefined : 0,
          }}
        >
          {/* Diagnostic badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-danger/30 bg-danger-soft text-danger text-sm font-medium">
            <Heart className="w-4 h-4" />
            <span>Diagnostic : Page introuvable</span>
          </div>

          <h2
            className="text-2xl sm:text-3xl lg:text-4xl font-bold text-texte "
          >
            Cette page a besoin d&apos;un{" "}
            <span className="text-texte-action">médecin</span>
          </h2>

          <p className="text-texte-discret text-base sm:text-lg max-w-md mx-auto leading-relaxed">
            Il semble que la page que vous cherchez n&apos;existe pas, a été
            déplacée ou est en consultation ailleurs.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2.5 px-8 py-4 text-base font-semibold bg-action text-on-action hover:bg-action-hover rounded-2xl transition-colors duration-300"
            >
              <Home className="w-5 h-5" />
              <span>Retour à l&apos;accueil</span>
            </Link>

            <button
              onClick={() => window.history.back()}
              className="inline-flex items-center justify-center gap-2.5 px-8 py-4 text-base font-medium text-texte-discret border border-bordure rounded-2xl hover:bg-surface-alt hover:text-texte transition-colors duration-300"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Page précédente</span>
            </button>
          </div>

          {/* Search suggestion */}
          <div className="pt-6">
            <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-surface-alt border border-bordure text-texte-discret text-sm">
              <Search className="w-4 h-4" />
              <span>
                Essayez de vérifier l&apos;URL ou utilisez la navigation
              </span>
            </div>
          </div>
        </div>

        {/* Bottom decoration: MedConnecte brand */}
        <div
          className={`text-center mt-16 transition-all duration-700 delay-500 ${showContent ? "opacity-100" : "opacity-0"
            }`}
        >
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-texte-discret hover:text-texte transition-colors"
          >
            <LogoMarque largeur={24} alt="" className="opacity-60 hover:opacity-100 transition-opacity duration-300" />
            <span
              className="text-sm font-bold"
            >
              MedConnecte
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
