"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  Headset, KeyRound, MessageSquare, Loader2, CheckCircle2, AlertCircle, ShieldCheck, ArrowRight, RotateCcw, ScanLine,
} from "lucide-react";
import {
  redeemConsentCode, requestConsentOtp, verifyConsentOtp,
  ConsentResult, OtpRequested,
} from "@/lib/api_consent";
import { ApiError } from "@/lib/api_auth";
import { QrScanner } from "@/components/QrScanner";

type Mode = "code" | "sms";

export default function AccueilPage() {
  const { user, profile } = useAuth();
  const structureId = profile?.structureId ?? user?.structureId ?? "";

  const [mode, setMode] = useState<Mode>("code");

  // Flux code
  const [code, setCode] = useState("");

  // Flux SMS
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState<OtpRequested | null>(null);
  const [otpCode, setOtpCode] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ConsentResult | null>(null);
  const [scanning, setScanning] = useState(false);

  const errMsg = (e: unknown) =>
    e instanceof ApiError ? e.message : "Une erreur est survenue. Réessayez.";

  const resetAll = () => {
    setCode(""); setPhone(""); setOtp(null); setOtpCode("");
    setError(""); setResult(null);
  };

  const doRedeem = async (value: string) => {
    setLoading(true); setError(""); setResult(null);
    try {
      setResult(await redeemConsentCode(value.trim()));
      setCode("");
    } catch (e) { setError(errMsg(e)); }
    finally { setLoading(false); }
  };

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    doRedeem(code);
  };

  const handleScanned = (scanned: string) => {
    setScanning(false);
    setCode(scanned);
    doRedeem(scanned);
  };

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(""); setResult(null);
    try {
      setOtp(await requestConsentOtp(phone.trim()));
    } catch (e) { setError(errMsg(e)); }
    finally { setLoading(false); }
  };

  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) return;
    setLoading(true); setError("");
    try {
      setResult(await verifyConsentOtp(otp.patientId, otpCode.trim()));
      setOtp(null); setOtpCode(""); setPhone("");
    } catch (e) { setError(errMsg(e)); }
    finally { setLoading(false); }
  };

  const cls =
    "w-full px-4 py-3 bg-surface  border border-bordure  rounded-xl text-texte  placeholder:text-texte-discret focus:outline-none focus:border-action text-sm transition-all";

  if (!structureId) {
    return (
      <div className="max-w-xl mx-auto mt-10 flex items-center gap-3 p-4 rounded-2xl bg-attention-soft border border-bordure text-attention-texte text-sm">
        <AlertCircle className="w-5 h-5 flex-shrink-0" />
        Cette page est réservée au personnel rattaché à une structure.
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-fade-in">
      {/* En-tête */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-action flex items-center justify-center text-on-action shadow-sm ">
          <Headset className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-texte ">Accueil patient</h1>
          <p className="text-sm text-texte-discret ">Enregistrer le partage du dossier d&apos;un patient avec votre structure</p>
        </div>
      </div>

      {/* Résultat de succès */}
      {result && (
        <div className="p-5 rounded-2xl bg-action-soft border border-bordure space-y-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-texte-action flex-shrink-0" />
            <div>
              <p className="font-semibold text-texte ">
                {result.patient.prenom} {result.patient.nom}
              </p>
              <p className="text-sm text-texte-action">{result.message}</p>
            </div>
          </div>
          <button onClick={resetAll} className="flex items-center gap-2 text-sm font-medium text-texte-discret hover:text-texte ">
            <RotateCcw className="w-4 h-4" /> Enregistrer un autre patient
          </button>
        </div>
      )}

      {!result && (
        <div className="bg-surface border border-bordure rounded-2xl overflow-hidden">
          {/* Onglets */}
          <div className="flex border-b border-bordure ">
            {([
              { m: "code" as Mode, label: "Code du patient", icon: <KeyRound className="w-4 h-4" /> },
              { m: "sms" as Mode, label: "Envoyer par SMS", icon: <MessageSquare className="w-4 h-4" /> },
            ]).map(t => (
              <button
                key={t.m}
                onClick={() => { setMode(t.m); setError(""); }}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-medium transition-colors ${mode === t.m ? "text-texte-action border-b-2 border-bordure bg-action-soft" : "text-texte-discret hover:text-texte "}`}
              >
                {t.icon}{t.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {error && (
              <div className="flex gap-2 p-3 mb-4 rounded-xl bg-danger-soft border border-bordure text-danger text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
              </div>
            )}

            {/* Flux 1 : code présenté par le patient */}
            {mode === "code" && (
              <form onSubmit={submitCode} className="space-y-4">
                <p className="text-sm text-texte-discret ">
                  Demandez au patient d&apos;ouvrir <span className="font-medium text-texte ">« Partager mon dossier »</span> dans son application, puis scannez son QR (ou saisissez le code).
                </p>
                <button
                  type="button"
                  onClick={() => { setError(""); setScanning(true); }}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-texte-action border border-bordure bg-action-soft hover:bg-action-soft transition-all"
                >
                  <ScanLine className="w-4 h-4" /> Scanner le QR
                </button>
                <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-texte-discret">
                  <span className="h-px flex-1 bg-surface-alt " />
                  ou saisir le code
                  <span className="h-px flex-1 bg-surface-alt " />
                </div>
                <input
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  className={`${cls} text-center text-2xl font-bold tracking-[0.3em] uppercase`}
                  placeholder="A7K3QM"
                  maxLength={12}
                />
                <button type="submit" disabled={loading || code.trim().length < 4}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-on-action bg-action hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  Valider l&apos;accès
                </button>
              </form>
            )}

            {/* Flux 2 : OTP par SMS */}
            {mode === "sms" && !otp && (
              <form onSubmit={sendOtp} className="space-y-4">
                <p className="text-sm text-texte-discret ">
                  Pour un patient sans smartphone : saisissez son numéro, il recevra un code par SMS à vous dicter.
                </p>
                <input
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className={cls}
                  placeholder="+224 622 00 00 00"
                  type="tel"
                />
                <button type="submit" disabled={loading || phone.trim().length < 6}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-on-action bg-action hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  Envoyer le code
                </button>
              </form>
            )}

            {mode === "sms" && otp && (
              <form onSubmit={submitOtp} className="space-y-4">
                <div className="flex gap-2 p-3 rounded-xl bg-action-soft border border-bordure text-texte-action text-sm">
                  <MessageSquare className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{otp.message}</span>
                </div>
                <input
                  autoFocus
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  className={`${cls} text-center text-2xl font-bold tracking-[0.4em]`}
                  placeholder="123456"
                  inputMode="numeric"
                  maxLength={6}
                />
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setOtp(null); setOtpCode(""); }}
                    className="px-4 py-3 rounded-xl text-sm font-medium text-texte-discret border border-bordure hover:bg-surface-alt ">
                    Retour
                  </button>
                  <button type="submit" disabled={loading || otpCode.length < 4}
                    className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-on-action bg-action hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                    Valider l&apos;accès
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <p className="text-xs text-texte-discret text-center">
        Le patient reste seul maître de ses données : ce partage n&apos;est enregistré qu&apos;avec son consentement (code ou SMS).
      </p>

      {scanning && <QrScanner onDetected={handleScanned} onClose={() => setScanning(false)} />}
    </div>
  );
}
