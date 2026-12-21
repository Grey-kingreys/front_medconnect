"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, Send, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { forgotPassword, ApiError } from "@/lib/api_auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await forgotPassword(email);
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Impossible d'envoyer l'email. Vérifiez votre connexion.");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Écran de confirmation après envoi ──
  if (sent) {
    return (
      <div className="text-center space-y-6">
        {/* Success icon */}
        <div className="inline-flex">
          <div className="w-20 h-20 rounded-3xl bg-succes-soft border border-succes/30 flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10 text-succes-texte" />
          </div>
        </div>

        <div>
          <h2
            className="text-2xl font-extrabold text-texte mb-2"
          >
            Email envoyé !
          </h2>
          <p className="text-texte-discret text-sm leading-relaxed">
            Si un compte existe avec l&apos;adresse{" "}
            <span className="text-texte-action font-medium">{email}</span>,
            vous recevrez un lien de réinitialisation dans quelques instants.
          </p>
        </div>

        {/* Tips */}
        <div className="bg-surface-alt border border-bordure rounded-2xl p-4 text-left space-y-2">
          <p className="text-xs font-medium text-texte-discret ">💡 Conseils :</p>
          <ul className="text-xs text-texte-discret space-y-1.5">
            <li>• Vérifiez votre dossier spam/indésirables</li>
            <li>• Le lien expire dans 1 heure</li>
            <li>• Vous ne pouvez utiliser le lien qu&apos;une seule fois</li>
          </ul>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={() => { setSent(false); setEmail(""); }}
            className="w-full py-3 rounded-xl text-sm font-medium text-texte-discret border border-bordure hover:bg-surface-alt transition-all duration-200"
          >
            Renvoyer avec une autre adresse
          </button>

          <Link
            href="/auth/login"
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-medium text-texte-action hover:text-action-hover transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à la connexion
          </Link>
        </div>
      </div>
    );
  }

  // ── Formulaire de saisie email ──
  return (
    <>
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex mb-4">
          <div className="w-16 h-16 rounded-2xl bg-action-soft border border-bordure flex items-center justify-center">
            <Mail className="w-8 h-8 text-texte-action" />
          </div>
        </div>
        <h2
          className="text-2xl sm:text-3xl font-extrabold text-texte mb-2"
        >
          Mot de passe oublié ?
        </h2>
        <p className="text-texte-discret text-sm leading-relaxed">
          Entrez votre adresse email et nous vous enverrons un lien pour
          réinitialiser votre mot de passe.
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-danger-soft border border-danger/30 text-danger text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-texte-discret mb-2">
            Adresse email
          </label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-texte-discret" />
            <input
              id="email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (error) setError(""); }}
              placeholder="vous@exemple.com"
              className="w-full pl-12 pr-4 py-3.5 bg-surface border border-bordure rounded-xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-action focus:ring-2 focus:ring-action/40 transition-colors duration-200 text-sm"
              autoFocus
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="group relative w-full py-3.5 rounded-xl text-sm font-semibold bg-action text-on-action hover:bg-action-hover transition-colors duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <span className="relative flex items-center justify-center gap-2">
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
            {loading ? "Envoi en cours..." : "Envoyer le lien"}
          </span>
        </button>
      </form>

      {/* Footer */}
      <p className="mt-8 text-center">
        <Link
          href="/auth/login"
          className="inline-flex items-center gap-2 text-sm font-medium text-texte-discret hover:text-texte transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour à la connexion
        </Link>
      </p>
    </>
  );
}
