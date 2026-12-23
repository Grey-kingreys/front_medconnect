"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  ChevronRight,
  LayoutDashboard,
  LogOut,
} from "lucide-react";
import { LogoMarque } from "@/components/LogoMarque";
import { useAuth } from "@/hooks/useAuth";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

const SHOW_TESTIMONIALS = false; // Masquer jusqu'à remplacement avec vrais utilisateurs

const baseNavLinks = [
  { label: "Catalogue", href: "/catalogue" },
  { label: "Fonctionnalités", href: "#features" },
  { label: "Comment ça marche", href: "#how-it-works" },
  ...(SHOW_TESTIMONIALS ? [{ label: "Témoignages", href: "#testimonials" }] : []),
  { label: "Tarifs", href: "#pricing" },
];

const navLinks = baseNavLinks;

const sAbonnerAucun = () => () => {};

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const mounted = useSyncExternalStore(sAbonnerAucun, () => true, () => false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { user, isAuthenticated, loading, logout } = useAuth();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const initials = user
    ? `${user.prenom[0] || ""}${user.nom[0] || ""}`.toUpperCase()
    : "";

  return (
    <header
      id="navbar"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-surface py-3 border-b border-bordure"
          : "bg-transparent py-5"
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <LogoMarque largeur={40} alt="" priority className="transition-transform duration-300 group-hover:scale-105" />
          <span
            className="text-xl font-bold tracking-tight text-texte"
          >
            MedConnecte
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative px-4 py-2 text-sm font-medium text-texte-discret hover:text-texte-action transition-colors duration-300 group"
            >
              {link.label}
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-action group-hover:w-3/4 transition-all duration-300 rounded-full" />
            </a>
          ))}
        </div>

        {/* Desktop CTA */}
        <div className="hidden lg:flex items-center gap-3">
          <ThemeSwitcher />
          {mounted && !loading && isAuthenticated && user ? (
            <>
              {/* Bouton Mon espace */}
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2.5 px-5 py-2.5 text-sm font-semibold bg-action text-on-action hover:bg-action-hover rounded-xl transition-colors duration-300"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Mon espace</span>
              </Link>

              {/* Avatar + nom */}
              <div className="flex items-center gap-2 pl-2 border-l border-bordure">
                <div className="w-8 h-8 rounded-lg bg-action flex items-center justify-center">
                  <span className="text-xs font-bold text-on-action">{initials}</span>
                </div>
                <span className="text-sm text-texte-discret font-medium max-w-[100px] truncate">
                  {user.prenom}
                </span>
              </div>
            </>
          ) : mounted && !loading ? (
            <>
              <a
                href="/auth/login"
                className="px-5 py-2.5 text-sm font-medium text-texte-discret hover:text-texte border border-bordure hover:bg-surface-alt rounded-xl transition-colors duration-300"
              >
                Se connecter
              </a>
              <a
                href="/auth/register"
                className="group px-5 py-2.5 text-sm font-semibold bg-action text-on-action hover:bg-action-hover rounded-xl transition-colors duration-300"
              >
                <span className="flex items-center gap-1.5">
                  Commencer
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform duration-300" />
                </span>
              </a>
            </>
          ) : (
            <div className="w-[200px]" /> /* Placeholder during loading/mounting */
          )}
        </div>

        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="lg:hidden p-2 text-texte-discret hover:text-texte transition-colors"
          aria-label="Toggle menu"
          id="mobile-menu-toggle"
        >
          {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {/* Mobile Menu */}
      <div
        className={`lg:hidden overflow-hidden transition-all duration-500 ${
          isMobileOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="mx-4 mt-3 rounded-2xl p-4 space-y-1 border border-bordure bg-surface">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setIsMobileOpen(false)}
              className="block px-4 py-3 text-sm font-medium text-texte-discret hover:text-texte-action hover:bg-surface-alt rounded-xl transition-colors duration-200"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-3 mt-3 border-t border-bordure space-y-2">
            <div className="flex justify-between items-center px-4 py-2">
              <span className="text-sm font-medium text-texte-discret">Thème</span>
              <ThemeSwitcher />
            </div>
            {mounted && !loading && isAuthenticated && user ? (
              <>
                {/* Mobile: Mon espace */}
                <Link
                  href="/dashboard"
                  onClick={() => setIsMobileOpen(false)}
                  className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-center bg-action text-on-action hover:bg-action-hover rounded-xl transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Mon espace
                </Link>
                {/* Mobile: Déconnexion */}
                <button
                  onClick={async () => {
                    setIsMobileOpen(false);
                    await handleLogout();
                  }}
                  disabled={isLoggingOut}
                  className="flex items-center justify-center gap-2 w-full px-4 py-3 text-sm font-medium text-texte-discret border border-bordure rounded-xl hover:bg-surface-alt hover:text-danger hover:border-danger/30 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isLoggingOut ? (
                    <svg
                      className="w-4 h-4 animate-spin text-texte-discret"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <LogOut className="w-4 h-4" />
                  )}
                  {isLoggingOut ? "Déconnexion..." : "Se déconnecter"}
                </button>
              </>
            ) : mounted && !loading ? (
              <>
                <a
                  href="/auth/login"
                  className="block px-4 py-3 text-sm font-medium text-center text-texte-discret border border-bordure rounded-xl hover:bg-surface-alt transition-colors"
                >
                  Se connecter
                </a>
                <a
                  href="/auth/register"
                  onClick={() => setIsMobileOpen(false)}
                  className="block px-4 py-3 text-sm font-semibold text-center bg-action text-on-action hover:bg-action-hover rounded-xl transition-colors"
                >
                  Commencer gratuitement
                </a>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
