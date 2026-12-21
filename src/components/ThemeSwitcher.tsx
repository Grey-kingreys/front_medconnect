"use client";

import { useState, useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Monitor } from "lucide-react";

export function ThemeSwitcher({ up = false }: { up?: boolean }) {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Éviter les erreurs d'hydratation
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!mounted) return <div className="w-9 h-9" />; // Placeholder

  const themes = [
    { name: "Clair", value: "light", icon: Sun },
    { name: "Sombre", value: "dark", icon: Moon },
    { name: "Système", value: "system", icon: Monitor },
  ];

  const CurrentIcon =
    theme === "system"
      ? Monitor
      : theme === "light" || resolvedTheme === "light"
      ? Sun
      : Moon;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center w-9 h-9 rounded-xl text-texte-discret hover:text-texte hover:bg-surface-alt transition-colors"
        aria-label="Changer le thème"
      >
        <CurrentIcon className="w-4 h-4" />
      </button>

      {isOpen && (
        <div 
          className={`absolute right-0 w-36 bg-surface border border-bordure rounded-xl shadow-sm overflow-hidden z-50 animate-slide-up ${
            up ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          <div className="py-1">
            {themes.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.value}
                  onClick={() => {
                    setTheme(t.value);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
                    theme === t.value
                      ? "text-texte-action bg-action-soft"
                      : "text-texte-discret hover:bg-surface-alt"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
