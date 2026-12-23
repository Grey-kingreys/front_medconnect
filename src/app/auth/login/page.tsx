"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Mail, Lock, Eye, EyeOff, LogIn, Loader2, AlertCircle } from "lucide-react";
import { login, ApiError } from "@/lib/api_auth";
import { useTerminerConnexion } from "@/hooks/useAuth";
import { pontDesktop } from "@/lib/caisse/contrat_desktop";
import ComptesDemo from "@/components/ComptesDemo";
import { lireEtEffacerMotif, MESSAGES_DECONNEXION, type MotifDeconnexion } from "@/lib/deconnexion_forcee";

export default function LoginPage() {
  const terminerConnexion = useTerminerConnexion();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [motifDeconnexion, setMotifDeconnexion] = useState<MotifDeconnexion | null>(null);

  // Motif d'une déconnexion forcée, lu après le montage (stockage absent au rendu serveur)
  useEffect(() => {
    const motif = lireEtEffacerMotif();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (motif) setMotifDeconnexion(motif);
  }, []);

  // Application desktop seulement : avertit quand il n'y a pas d'internet (le web n'a pas de pont).
  // `horsLigne` et non `!enLigne` : sans utilisateur connecté, le moteur reste en démarrage ou non enregistré
  // (jamais EN_LIGNE) alors que le serveur répond ; seul un contact échoué pose HORS_LIGNE.
  const [horsLigneDesktop, setHorsLigneDesktop] = useState(false);
  useEffect(() => {
    const pont = pontDesktop();
    if (!pont) return;
    let actif = true;
    pont.etat().then((e) => actif && setHorsLigneDesktop(e.horsLigne)).catch(() => {});
    const retirer = pont.surEtat((e) => setHorsLigneDesktop(e.horsLigne));
    return () => {
      actif = false;
      retirer();
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await login(form.email, form.password);
      // Contexte Auth mis à jour (jeton, utilisateur, cookie témoin) puis tableau de bord
      terminerConnexion(res.data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Impossible de se connecter. Vérifiez votre connexion.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Header */}
      <div className="text-center mb-8">
        <h2
          className="text-2xl sm:text-3xl font-extrabold text-texte mb-2"
        >
          Bon retour !
        </h2>
        <p className="text-texte-discret text-sm">
          Connectez-vous à votre compte MedConnecte
        </p>
      </div>

      {motifDeconnexion && (
        <div role="status" className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-danger-soft border border-danger/30 text-danger text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{MESSAGES_DECONNEXION[motifDeconnexion]}</span>
        </div>
      )}

      {horsLigneDesktop && (
        <div role="status" className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-danger-soft border border-danger/30 text-danger text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Pas de connexion internet. Pour vendre sur ce poste, le dernier utilisateur connecté doit rester connecté ; changer
            d&apos;utilisateur demande internet.
          </span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-danger-soft border border-danger/30 text-danger text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Email */}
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
              value={form.email}
              onChange={handleChange}
              placeholder="vous@exemple.com"
              className="w-full pl-12 pr-4 py-3.5 bg-surface border border-bordure rounded-xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-action focus:ring-2 focus:ring-action/40 transition-colors duration-200 text-sm"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="password" className="block text-sm font-medium text-texte-discret ">
              Mot de passe
            </label>
            <Link
              href="/auth/forgot-password"
              className="text-xs font-medium text-texte-action hover:text-action-hover transition-colors"
            >
              Mot de passe oublié ?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-texte-discret" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              className="w-full pl-12 pr-12 py-3.5 bg-surface border border-bordure rounded-xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-action focus:ring-2 focus:ring-action/40 transition-colors duration-200 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-texte-discret hover:text-texte transition-colors"
              aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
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
              <LogIn className="w-5 h-5" />
            )}
            {loading ? "Connexion en cours..." : "Se connecter"}
          </span>
        </button>
      </form>

      {/* Footer */}
      <p className="mt-8 text-center text-sm text-texte-discret">
        Pas encore de compte ?{" "}
        <Link
          href="/auth/register"
          className="font-medium text-texte-action hover:text-action-hover transition-colors"
        >
          Créer un compte
        </Link>
      </p>

      {/* Comptes de démonstration : aucun rendu si le mode est désactivé */}
      <ComptesDemo />
    </>
  );
}
