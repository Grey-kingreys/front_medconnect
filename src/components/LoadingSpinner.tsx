"use client";

import { LogoMarque } from "@/components/LogoMarque";

interface LoadingSpinnerProps {
  message?: string;
  fullPage?: boolean;
}

export function LoadingSpinner({ message = "Chargement...", fullPage = false }: LoadingSpinnerProps) {
  const content = (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <LogoMarque largeur={fullPage ? 64 : 48} />
      </div>
      <div className="flex flex-col items-center">
        <p className="text-sm font-semibold text-texte-action animate-pulse">
          {message}
        </p>
        <div className="mt-2 w-32 h-1 bg-surface-alt rounded-full overflow-hidden">
          <div className="w-1/2 h-full bg-action animate-loading-bar" />
        </div>
      </div>
    </div>
  );

  if (fullPage) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-surface">
        {content}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center p-8">
      {content}
    </div>
  );
}
