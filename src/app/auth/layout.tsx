import { LogoMarque } from "@/components/LogoMarque";
import Link from "next/link";
import ToastProvider from "@/components/Toast";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Notifications à l'écran disponibles sur les pages de connexion.
    <ToastProvider>
    <div className="relative min-h-screen flex bg-surface-alt overflow-hidden">
      {/* Left panel - Branding (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[40%] relative flex-col justify-between p-12">
        <div className="relative z-10">
          {/* Logo */}
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <LogoMarque largeur={40} alt="" priority />
            <span
              className="text-xl font-bold tracking-tight text-texte"
            >
              MedConnecte
            </span>
          </Link>
        </div>

        {/* Tagline */}
        <div className="relative z-10 space-y-6">
          <h1
            className="text-4xl xl:text-5xl font-extrabold text-texte leading-tight"
          >
            Votre santé,
            <br />
            <span className="text-texte-action">connectée</span>
            <br />
            et protégée
          </h1>
          <p className="text-lg text-texte-discret max-w-md leading-relaxed">
            Carnet de santé numérique, géolocalisation médicale, urgences et
            orientation IA, tout dans votre poche.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-3">
            {["Sécurisé", "Hors-ligne", "Gratuit"].map((tag) => (
              <span
                key={tag}
                className="px-3 py-1.5 text-xs font-medium text-texte-action bg-action-soft border border-bordure rounded-full"
              >
                ✓ {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="relative z-10 text-sm text-texte-discret">
          © {new Date().getFullYear()} MedConnecte. Tous droits réservés.
        </p>
      </div>

      {/* Right panel - Form */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="relative w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex justify-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <LogoMarque largeur={40} alt="" priority />
              <span
                className="text-xl font-bold tracking-tight text-texte"
              >
                MedConnecte
              </span>
            </Link>
          </div>

          {/* Card */}
          <div className="bg-surface border border-bordure rounded-3xl p-8 sm:p-10 shadow-sm ">
            {children}
          </div>
        </div>
      </div>
    </div>
    </ToastProvider>
  );
}
