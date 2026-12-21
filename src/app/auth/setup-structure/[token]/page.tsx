"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { Building2, Mail, Lock, User, Phone, MapPin, Loader2, ArrowRight, CheckCircle2, ShieldCheck, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { verifyInviteToken, setupStructure, MyStructure } from "@/lib/api_structure";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api_auth";
import ReglesMotDePasse, { descriptionMotDePasse } from "@/components/ReglesMotDePasse";
import { motDePasseValide, MSG_REGLES_NON_RESPECTEES, LONGUEUR_MAX_MOT_DE_PASSE } from "@/lib/regles_mot_de_passe";

export default function SetupStructurePage() {
  const router = useRouter();
  const params = useParams();
  const token = params.token as string;
  const { loginUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const champMotDePasse = useRef<HTMLInputElement>(null);
  const [structure, setStructure] = useState<MyStructure | null>(null);

  const [step, setStep] = useState(1); // 1: Info perso, 2: Info structure
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

  const [form, setForm] = useState({
    prenom: "",
    nom: "",
    telephone: "",
    password: "",
    passwordConfirm: "",
    structureNom: "",
    adresse: "",
    ville: "",
    structureTelephone: "",
    description: "",
  });

  useEffect(() => {
    async function verify() {
      try {
        const res = await verifyInviteToken(token);
        setStructure(res.data);
        setForm((prev) => ({ ...prev, structureNom: res.data.nom }));
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Lien invalide ou expiré.");
      } finally {
        setLoading(false);
      }
    }
    verify();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      setPasswordError("");
      if (!motDePasseValide(form.password)) {
        setPasswordError(MSG_REGLES_NON_RESPECTEES);
        champMotDePasse.current?.focus();
        return;
      }
      if (form.password !== form.passwordConfirm) {
        setError("Les mots de passe ne correspondent pas.");
        return;
      }
      setError("");
      setStep(2);
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await setupStructure(token, {
        nom: form.nom,
        prenom: form.prenom,
        telephone: form.telephone,
        password: form.password,
        structureNom: form.structureNom,
        adresse: form.adresse,
        ville: form.ville,
        structureTelephone: form.structureTelephone || undefined,
        description: form.description || undefined,
      });
      // Login with the returned token (refresh token via cookie httpOnly)
      loginUser({
        access_token: res.data.access_token,
        user: res.data.user,
      });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Une erreur est survenue lors de la configuration.");
      setStep(1); // Go back if error to allow correcting
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "w-full py-3 pr-4 bg-surface  border border-bordure  rounded-xl text-texte  placeholder:text-texte-discret focus:outline-none focus:border-action focus:ring-2 focus:ring-action/40 transition-all text-sm";

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-texte-action animate-spin mb-4" />
        <p className="text-texte-discret animate-pulse">Vérification de l&apos;invitation...</p>
      </div>
    );
  }

  if (error && !structure) {
    return (
      <div className="w-full max-w-md mx-auto relative group">
        <div className="relative bg-surface border border-bordure rounded-2xl p-8 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-danger-soft flex items-center justify-center mx-auto mb-6">
            <ShieldCheck className="w-8 h-8 text-danger" />
          </div>
          <h2 className="text-2xl font-bold text-texte mb-2">
            Lien Invalide
          </h2>
          <p className="text-texte-discret mb-8 text-sm">{error}</p>
          <Link
            href="/auth/login"
            className="inline-flex items-center justify-center w-full px-4 py-3 rounded-xl text-sm font-semibold bg-action text-on-action hover:bg-action-hover transition-colors"
          >
            Retour à la connexion
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg mx-auto relative group animate-fade-in">
      <div className="relative bg-surface border border-bordure rounded-2xl p-8 shadow-sm">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-action-soft mb-4 border border-bordure">
            <Building2 className="w-8 h-8 text-texte-action" />
          </div>
          <h1 className="text-2xl font-bold text-texte mb-2">
            Configuration
          </h1>
          <p className="text-sm text-texte-discret ">
            Bienvenue ! Configurez votre compte administrateur pour <strong className="text-texte ">{structure?.nom}</strong>.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-danger-soft border border-danger/30 text-danger text-sm">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 animate-slide-up">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-action-soft text-texte-action text-xs font-bold border border-bordure">1</div>
                <h3 className="text-sm font-semibold text-texte ">Vos informations</h3>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-texte-discret mb-2">Prénom <span className="text-danger">*</span></label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
                    <input type="text" required placeholder="Mamadou" className={`${inputCls} pl-12`} value={form.prenom} onChange={e => setForm({ ...form, prenom: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-texte-discret mb-2">Nom <span className="text-danger">*</span></label>
                  <input type="text" required placeholder="Diallo" className={`${inputCls} pl-4`} value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-texte-discret mb-2">Téléphone (Admin) <span className="text-danger">*</span></label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
                  <input type="tel" required placeholder="+224 622..." className={`${inputCls} pl-12`} value={form.telephone} onChange={e => setForm({ ...form, telephone: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-texte-discret mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
                  <input type="email" disabled value={structure?.email || ""} className={`${inputCls} pl-12 opacity-60 cursor-not-allowed`} />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-texte-discret mb-2">Mot de passe <span className="text-danger">*</span></label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
                  <input id="password" name="password" ref={champMotDePasse} type={showPassword ? "text" : "password"} required maxLength={LONGUEUR_MAX_MOT_DE_PASSE} autoComplete="new-password" aria-invalid={passwordError ? true : undefined} aria-describedby={descriptionMotDePasse("password", passwordError)} className={`${inputCls} pl-12 pr-12`} value={form.password} onChange={e => { setForm({ ...form, password: e.target.value }); setPasswordError(""); }} />
                  <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={showPassword} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-texte-discret hover:text-texte transition-colors focus:outline-none focus:text-texte-action">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <ReglesMotDePasse motDePasse={form.password} idChamp="password" erreur={passwordError} />
              </div>

              <div>
                <label htmlFor="passwordConfirm" className="block text-sm font-medium text-texte-discret mb-2">Confirmer mot de passe <span className="text-danger">*</span></label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
                  <input id="passwordConfirm" type={showPasswordConfirm ? "text" : "password"} required maxLength={LONGUEUR_MAX_MOT_DE_PASSE} autoComplete="new-password" placeholder="Confirmez" className={`${inputCls} pl-12 pr-12`} value={form.passwordConfirm} onChange={e => setForm({ ...form, passwordConfirm: e.target.value })} />
                  <button type="button" onClick={() => setShowPasswordConfirm(v => !v)} aria-label={showPasswordConfirm ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={showPasswordConfirm} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-texte-discret hover:text-texte transition-colors focus:outline-none focus:text-texte-action">
                    {showPasswordConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" className="w-full group relative flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold bg-action text-on-action hover:bg-action-hover transition-colors mt-6">
                <span className="relative flex items-center gap-2">Suivant <ArrowRight className="w-4 h-4" /></span>
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-slide-up">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-action-soft text-texte-action text-xs font-bold border border-bordure">2</div>
                <h3 className="text-sm font-semibold text-texte ">Infos de la structure</h3>
              </div>

              <div>
                <label className="block text-sm font-medium text-texte-discret mb-2">Nom de la structure <span className="text-danger">*</span></label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
                  <input type="text" required className={`${inputCls} pl-12`} value={form.structureNom} onChange={e => setForm({ ...form, structureNom: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-texte-discret mb-2">Téléphone (Structure)</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
                  <input type="tel" placeholder="+224 622..." className={`${inputCls} pl-12`} value={form.structureTelephone} onChange={e => setForm({ ...form, structureTelephone: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-texte-discret mb-2">Ville <span className="text-danger">*</span></label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
                  <input type="text" required placeholder="Conakry" className={`${inputCls} pl-12`} value={form.ville} onChange={e => setForm({ ...form, ville: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-texte-discret mb-2">Adresse détaillée <span className="text-danger">*</span></label>
                <input type="text" required placeholder="Quartier, commune..." className={`${inputCls} pl-4`} value={form.adresse} onChange={e => setForm({ ...form, adresse: e.target.value })} />
              </div>

              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setStep(1)} className="flex-1 px-4 py-3 rounded-xl text-sm font-medium text-texte-discret border border-bordure hover:bg-surface-alt transition-all">
                  Retour
                </button>
                <button type="submit" disabled={saving} className="flex-[2] group relative flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold bg-action text-on-action hover:bg-action-hover transition-colors disabled:opacity-60">
                  <span className="relative flex items-center gap-2">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    {saving ? "Configuration..." : "Terminer"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
