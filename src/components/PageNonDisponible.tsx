import Link from "next/link";
import { Lock } from "lucide-react";

export default function PageNonDisponible() {
  return (
    <section
      aria-labelledby="titre-page-non-disponible"
      className="max-w-xl mx-auto mt-8 bg-surface border border-bordure rounded-2xl p-6 sm:p-8 text-center"
    >
      <div className="mx-auto mb-4 w-12 h-12 rounded-xl bg-surface-alt flex items-center justify-center text-texte-discret">
        <Lock className="w-6 h-6" aria-hidden="true" />
      </div>
      <h1
        id="titre-page-non-disponible"
        className="text-lg font-semibold text-texte mb-2"
      >
        Cette page n&apos;est pas disponible pour votre compte.
      </h1>
      <p className="text-sm text-texte-discret mb-6">
        Si vous pensez en avoir besoin, adressez-vous à l&apos;administrateur de votre établissement.
      </p>
      <Link
        href="/dashboard"
        className="inline-flex px-4 py-2 rounded-xl text-sm font-medium bg-action-soft text-texte-action hover:bg-action-hover hover:text-on-action transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-action"
      >
        Retour à l&apos;accueil
      </Link>
    </section>
  );
}
