"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  ArrowLeft,
} from "lucide-react";
import { verifyResetToken, resetPassword, ApiError } from "@/lib/api_auth";
import ReglesMotDePasse, { descriptionMotDePasse } from "@/components/ReglesMotDePasse";
import {
  motDePasseValide,
  messageErreurNouveauMotDePasse,
  MSG_REGLES_NON_RESPECTEES,
  LONGUEUR_MAX_MOT_DE_PASSE,
} from "@/lib/regles_mot_de_passe";

type PageState = "verifying" | "form" | "success" | "invalid";

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="text-center space-y-6 py-8">
          <Loader2 className="w-12 h-12 text-texte-action animate-spin mx-auto" />
          <p className="text-sm text-texte-discret ">Chargement...</p>
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [state, setState] = useState<PageState>("verifying");
  const [email, setEmail] = useState("");
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const champMotDePasse = useRef<HTMLInputElement>(null);

  // Vérification du token au montage
  const verify = useCallback(async () => {
    if (!token) {
      setState("invalid");
      return;
    }
    try {
      const res = await verifyResetToken(token);
      setEmail(res.data.email);
      setState("form");
    } catch {
      setState("invalid");
    }
  }, [token]);

  useEffect(() => {
    // Dette préexistante : vérification du lien au montage
    // eslint-disable-next-line react-hooks/set-state-in-effect
    verify();
  }, [verify]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError("");
    if (e.target.name === "password") setPasswordError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPasswordError("");

    if (!motDePasseValide(form.password)) {
      setPasswordError(MSG_REGLES_NON_RESPECTEES);
      champMotDePasse.current?.focus();
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, form.password);
      setState("success");
    } catch (err) {
      const erreurNouveau = messageErreurNouveauMotDePasse(err);
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setState("invalid");
        } else if (erreurNouveau) {
          setPasswordError(erreurNouveau);
          champMotDePasse.current?.focus();
        } else {
          setError(err.message);
        }
      } else {
        setError("Une erreur est survenue. Veuillez réessayer.");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Vérification en cours ──
  if (state === "verifying") {
    return (
      <div className="text-center space-y-6 py-8">
        <Loader2 className="w-12 h-12 text-texte-action animate-spin mx-auto" />
        <div>
          <h2
            className="text-xl font-bold text-texte mb-2"
          >
            Vérification du lien...
          </h2>
          <p className="text-sm text-texte-discret ">
            Nous vérifions la validité de votre lien de réinitialisation.
          </p>
        </div>
      </div>
    );
  }

  // ── Token invalide ou expiré ──
  if (state === "invalid") {
    return (
      <div className="text-center space-y-6">
        <div className="inline-flex">
          <div className="w-20 h-20 rounded-3xl bg-danger-soft border border-danger/30 flex items-center justify-center">
            <ShieldAlert className="w-10 h-10 text-danger" />
          </div>
        </div>

        <div>
          <h2
            className="text-2xl font-extrabold text-texte mb-2"
          >
            Lien invalide ou expiré
          </h2>
          <p className="text-texte-discret text-sm leading-relaxed">
            Ce lien de réinitialisation n&apos;est plus valide. Il a peut-être
            expiré ou a déjà été utilisé.
          </p>
        </div>

        <div className="space-y-3">
          <Link
            href="/auth/forgot-password"
            className="group relative flex items-center justify-center gap-2 w-full py-3.5 rounded-xl text-sm font-semibold bg-action text-on-action hover:bg-action-hover transition-colors duration-300 "
          >
            <span className="relative">Demander un nouveau lien</span>
          </Link>

          <Link
            href="/auth/login"
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-medium text-texte-discret hover:text-texte transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à la connexion
          </Link>
        </div>
      </div>
    );
  }

  // ── Succès ──
  if (state === "success") {
    return (
      <div className="text-center space-y-6">
        <div className="inline-flex">
          <div className="w-20 h-20 rounded-3xl bg-succes-soft border border-succes/30 flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10 text-succes-texte" />
          </div>
        </div>

        <div>
          <h2
            className="text-2xl font-extrabold text-texte mb-2"
          >
            Mot de passe réinitialisé !
          </h2>
          <p className="text-texte-discret text-sm leading-relaxed">
            Votre mot de passe a été changé avec succès. Vous pouvez maintenant
            vous connecter avec votre nouveau mot de passe.
          </p>
        </div>

        <Link
          href="/auth/login"
          className="group relative flex items-center justify-center gap-2 w-full py-3.5 rounded-xl text-sm font-semibold bg-action text-on-action hover:bg-action-hover transition-colors duration-300 "
        >
          <span className="relative">Se connecter</span>
        </Link>
      </div>
    );
  }

  // ── Formulaire de réinitialisation ──
  return (
    <>
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex mb-4">
          <div className="w-16 h-16 rounded-2xl bg-action-soft border border-bordure flex items-center justify-center">
            <KeyRound className="w-8 h-8 text-texte-action" />
          </div>
        </div>
        <h2
          className="text-2xl sm:text-3xl font-extrabold text-texte mb-2"
        >
          Nouveau mot de passe
        </h2>
        <p className="text-texte-discret text-sm">
          Choisissez un nouveau mot de passe pour{" "}
          <span className="text-texte-action font-medium">{email}</span>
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
        {/* New password */}
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-texte-discret mb-2">
            Nouveau mot de passe
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-texte-discret" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              ref={champMotDePasse}
              maxLength={LONGUEUR_MAX_MOT_DE_PASSE}
              autoComplete="new-password"
              aria-invalid={passwordError ? true : undefined}
              aria-describedby={descriptionMotDePasse("password", passwordError)}
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              className="w-full pl-12 pr-12 py-3.5 bg-surface border border-bordure rounded-xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-action focus:ring-2 focus:ring-action/40 transition-colors duration-200 text-sm"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-texte-discret hover:text-texte transition-colors"
              aria-label={showPassword ? "Masquer" : "Afficher"}
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          <ReglesMotDePasse motDePasse={form.password} idChamp="password" erreur={passwordError} />
        </div>

        {/* Confirm password */}
        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-texte-discret mb-2">
            Confirmer le mot de passe
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-texte-discret" />
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              required
              maxLength={LONGUEUR_MAX_MOT_DE_PASSE}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              className={`w-full pl-12 pr-4 py-3.5 bg-surface  border rounded-xl text-texte  placeholder:text-texte-discret focus:outline-none focus:ring-2 transition-colors duration-200 text-sm ${
                form.confirmPassword.length > 0 && form.password !== form.confirmPassword
                  ? "border-danger/30 focus:border-danger focus:ring-danger/40"
                  : form.confirmPassword.length > 0 && form.password === form.confirmPassword
                    ? "border-succes/30 focus:border-succes focus:ring-succes/40"
                    : "border-bordure focus:border-action focus:ring-action/40"
              }`}
            />
          </div>
          {form.confirmPassword.length > 0 && form.password !== form.confirmPassword && (
            <p className="mt-1.5 text-xs text-danger">Les mots de passe ne correspondent pas</p>
          )}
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
              <KeyRound className="w-5 h-5" />
            )}
            {loading ? "Réinitialisation..." : "Réinitialiser le mot de passe"}
          </span>
        </button>
      </form>
    </>
  );
}
