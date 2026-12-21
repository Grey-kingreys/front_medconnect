"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { X, Loader2, RefreshCw, ShieldCheck, AlertCircle } from "lucide-react";
import { generateShareCode, ShareCode } from "@/lib/api_consent";
import { ApiError } from "@/lib/api_auth";
import { useDialogA11y } from "@/hooks/useDialogA11y";

/**
 * Modal patient « Partager mon dossier ».
 * Génère un code éphémère (+ QR) à présenter à l'accueil d'une structure.
 * Le code expire (compte à rebours) et est à usage unique côté serveur.
 */
export function ShareDossierModal({ onClose }: { onClose: () => void }) {
  const [share, setShare] = useState<ShareCode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(0);
  const { dialogProps, titleId } = useDialogA11y({ isOpen: true, onClose });

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const s = await generateShareCode();
      setShare(s);
      setRemaining(s.expiresInSec);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Impossible de générer le code.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Dette de lint préexistante, hors périmètre de l'accessibilité (point 22) : chargement au montage conservé tel quel.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  // Compte à rebours
  useEffect(() => {
    if (remaining <= 0) return;
    const id = setInterval(() => setRemaining(r => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [remaining]);

  const expired = !!share && remaining <= 0;
  const mmss = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-texte/50 " onClick={onClose} aria-hidden="true" />
      <div {...dialogProps} className="relative w-full max-w-sm bg-surface border border-bordure rounded-3xl shadow-sm overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-bordure ">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-texte-action" />
            <h2 id={titleId} className="text-lg font-semibold text-texte ">Partager mon dossier</h2>
          </div>
          <button onClick={onClose} aria-label="Fermer" className="p-2 rounded-lg text-texte-discret hover:text-texte hover:bg-surface-alt "><X className="w-5 h-5" /></button>
        </div>

        <div className="p-6 flex flex-col items-center text-center gap-4">
          <p className="text-sm text-texte-discret ">
            Montrez ce code (ou le QR) à l&apos;accueil pour autoriser la structure à consulter votre dossier.
          </p>

          {loading && <Loader2 className="w-8 h-8 animate-spin text-texte-action my-6" />}

          {error && !loading && (
            <div className="flex gap-2 p-3 rounded-xl bg-danger-soft border border-bordure text-danger text-sm w-full">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
            </div>
          )}

          {share && !loading && (
            <>
              <div className={`relative rounded-2xl bg-surface p-3 border border-bordure ${expired ? "opacity-30" : ""}`}>
                {/* QR fourni par le backend en data URL */}
                <Image src={share.qrDataUrl} alt="QR de partage" width={200} height={200} unoptimized className="w-48 h-48" />
              </div>

              <div className="w-full">
                <p className="text-[11px] uppercase tracking-wider text-texte-discret mb-1">Code</p>
                <p className={`text-3xl font-extrabold tracking-[0.3em] text-texte ${expired ? "opacity-30" : ""}`}>
                  {share.code}
                </p>
              </div>

              {expired ? (
                <button onClick={load} className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-on-action bg-action hover:shadow-sm ">
                  <RefreshCw className="w-4 h-4" /> Régénérer un code
                </button>
              ) : (
                <p className="text-sm text-texte-discret ">
                  Expire dans <span className="font-semibold text-texte tabular-nums">{mmss}</span>
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
