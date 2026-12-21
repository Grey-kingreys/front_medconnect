"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/immutability, react/no-unescaped-entities */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect } from "react";
import { 
  Bot, 
  Send, 
  Sparkles, 
  Activity, 
  AlertTriangle, 
  ChevronRight, 
  History, 
  Stethoscope, 
  ArrowRight,
  Loader2,
  ShieldCheck,
  Info,
  Clock,
  X
} from "lucide-react";
import Link from "next/link";
import { createAutoDiagnostic, getAutoDiagnostics, AutoDiagnostic } from "@/lib/api_carnet";
import { useToast, messageErreurPour } from "@/hooks/useToast";

export default function DiagnosticPage() {
  const { notifier } = useToast();
  const [symptomes, setSymptomes] = useState("");
  const [lastSymptomes, setLastSymptomes] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<AutoDiagnostic[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await getAutoDiagnostics();
      setHistory(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    const message = symptomes.trim();
    if (!message) return;

    setLastSymptomes(message); // Garder trace de la question
    setSymptomes(""); 
    setAnalyzing(true);
    setResult(null);

    try {
      const res = await createAutoDiagnostic(message);
      setResult(res.data.analyseia);
      fetchHistory();
    } catch (err: any) {
      setSymptomes(message);
      notifier(messageErreurPour(err, "L'analyse de vos symptômes n'a pas pu aboutir. Vérifiez votre connexion puis réessayez."), "erreur");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-fade-in pb-20">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-[3rem] border border-bordure bg-surface-alt p-8 sm:p-12 text-texte shadow-sm">
        
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
          <div className="flex-1 space-y-6 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-alt border border-bordure">
              <Sparkles className="w-4 h-4 text-attention-texte" />
              <span className="text-xs font-black uppercase tracking-widest text-attention-texte">Intelligence Artificielle</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight">
              Orientation <span className="text-texte-action">IA</span>
            </h1>
            <p className="text-texte-discret text-lg leading-relaxed max-w-xl">
              Décrivez vos symptômes en langage naturel. Notre IA médicale analyse vos données pour vous orienter vers la meilleure prise en charge.
            </p>
            <div className="flex items-center justify-center md:justify-start gap-4">
               <p className="text-xs text-texte-discret">Aide à l&apos;orientation : <span className="text-texte font-bold">ne remplace pas l&apos;avis d&apos;un médecin.</span></p>
            </div>
          </div>
          
          <div className="w-48 h-48 sm:w-64 sm:h-64 rounded-[3rem] bg-action-soft flex items-center justify-center relative group overflow-hidden">
            <Bot className="w-24 h-24 sm:w-32 sm:h-32 text-texte-action group-hover:scale-110 transition-transform duration-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Input Section */}
        <div className="lg:col-span-7 space-y-6">
          {result ? (
            <div className="bg-surface border border-bordure rounded-[2.5rem] p-8 shadow-sm h-full">
              <h3 className="text-lg font-bold text-texte mb-6 flex items-center gap-3">
                <span className="w-8 h-8 rounded-lg bg-action-soft flex items-center justify-center text-texte-action text-sm">
                  <Bot className="w-4 h-4" />
                </span>
                Votre description
              </h3>
              <div className="p-6 bg-surface-alt rounded-3xl border border-bordure">
                <p className="text-texte leading-relaxed italic font-medium">
                  "{lastSymptomes}"
                </p>
              </div>
              <div className="mt-8 pt-8 border-t border-bordure">
                 <button 
                  onClick={() => {setResult(null); setSymptomes("");}}
                  className="px-6 py-3 bg-surface-alt hover:bg-surface-alt text-texte-discret rounded-xl font-bold transition-all flex items-center gap-2"
                >
                  <ArrowRight className="w-4 h-4 rotate-180" /> Nouvelle analyse
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-surface border border-bordure rounded-[2.5rem] p-8 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-texte flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-action-soft flex items-center justify-center text-texte-action text-sm">1</span>
                  Quels sont vos symptômes ?
                </h3>
                {symptomes && (
                  <button 
                    onClick={() => setSymptomes("")}
                    className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-danger hover:text-danger transition-colors bg-danger-soft px-3 py-1.5 rounded-full"
                  >
                    <X className="w-3 h-3" /> Vider le champ
                  </button>
                )}
              </div>
              
              <form onSubmit={handleAnalyze} className="space-y-6">
                <div className="relative">
                  <textarea 
                    value={symptomes}
                    onChange={(e) => setSymptomes(e.target.value)}
                    placeholder="Ex: J'ai mal à la tête depuis ce matin, j'ai un peu de fièvre et je me sens très fatigué..."
                    className="w-full h-48 px-6 py-5 bg-surface-alt border border-bordure rounded-3xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-action transition-all text-base leading-relaxed resize-none"
                    disabled={analyzing}
                  />
                  <div className="absolute bottom-4 right-6 text-[10px] font-bold text-texte-discret uppercase tracking-widest">
                    {symptomes.length} caractères
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={analyzing || !symptomes.trim()}
                  className="group w-full py-5 bg-action hover:bg-action-hover disabled:opacity-50 text-on-action rounded-[1.5rem] font-bold shadow-sm transition-all flex items-center justify-center gap-3 active:scale-95"
                >
                  {analyzing ? (
                    <>
                      <LoadingSpinner />
                      <span>Analyse en cours...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                      <span>Lancer l'analyse intelligente</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          <div className="p-6 bg-attention-soft border border-attention/10 rounded-3xl flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-attention-texte shrink-0" />
            <p className="text-xs text-attention-texte leading-relaxed italic">
              <strong>Attention :</strong> Cet outil est une aide à l'orientation basée sur l'IA. Il ne remplace en aucun cas un diagnostic médical professionnel. En cas d'urgence, contactez immédiatement le 15 ou rendez-vous aux urgences les plus proches.
            </p>
          </div>
        </div>

        {/* Results Section */}
        <div className="lg:col-span-5">
          {!result && !analyzing ? (
            <div className="bg-surface-alt border-2 border-dashed border-bordure rounded-[2.5rem] p-12 text-center h-full flex flex-col items-center justify-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-surface flex items-center justify-center text-texte-discret">
                <Activity className="w-10 h-10" />
              </div>
              <div>
                <p className="text-texte-discret font-bold">Prêt pour l'analyse</p>
                <p className="text-xs text-texte-discret">Remplissez le formulaire à gauche</p>
              </div>
            </div>
          ) : analyzing ? (
            <div className="bg-surface border border-bordure rounded-[2.5rem] p-12 text-center h-full flex flex-col items-center justify-center space-y-8 shadow-sm">
              <div className="relative">
                <div className="w-32 h-32 rounded-full border-4 border-action/10 border-t-action animate-spin" />
                <Bot className="absolute inset-0 m-auto w-12 h-12 text-texte-action animate-pulse" />
              </div>
              <div className="space-y-2">
                <p className="text-xl font-bold text-texte">Analyse médicale IA...</p>
                <div className="flex flex-col gap-1">
                  {["Traitement du langage naturel", "Identification des pathologies", "Génération des recommandations"].map((step, i) => (
                    <div key={i} className="flex items-center justify-center gap-2 text-xs text-texte-discret">
                      <div className="w-1.5 h-1.5 rounded-full bg-action animate-pulse" style={{ animationDelay: `${i*0.5}s` }} />
                      {step}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="animate-slide-up space-y-6">
              <div className="bg-surface border border-bordure rounded-[2.5rem] overflow-hidden shadow-sm">
                <div className={`p-6 ${result.confiance > 0.7 ? 'bg-succes-soft' : result.confiance > 0.4 ? 'bg-attention-soft' : 'bg-danger-soft'} text-texte`}>
                   <div className="flex items-center justify-between mb-4">
                     <span className="text-[10px] font-black uppercase tracking-widest text-texte-discret">Analyse terminée</span>
                     <div className="p-2 bg-surface-alt rounded-lg"><Stethoscope className="w-4 h-4" /></div>
                   </div>
                   <h4 className="text-2xl font-black tracking-tight">{result.maladie}</h4>
                   <p className="text-xs text-texte-discret mt-1">Indice de confiance : {(result.confiance * 100).toFixed(0)}%</p>
                </div>

                <div className="p-8 space-y-8">
                  <div className="space-y-3">
                    <h5 className="text-xs font-black uppercase tracking-widest text-texte-discret">Analyse & Conseils</h5>
                    <p className="text-sm text-texte leading-relaxed font-medium">
                      {result.reponse}
                    </p>
                  </div>

                  <Link href="/dashboard/map" className="block w-full">
                    <button className="w-full py-4 bg-action text-on-action rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-action-hover transition-all">
                      Trouver un médecin proche <ArrowRight className="w-4 h-4" />
                    </button>
                  </Link>
                </div>
              </div>
              
              <button 
                onClick={() => {setResult(null); setSymptomes(""); setLastSymptomes("");}}
                className="w-full py-4 text-texte-discret font-bold hover:text-texte transition-colors flex items-center justify-center gap-2"
              >
                <X className="w-4 h-4" /> Fermer l'analyse
              </button>
            </div>
          )}
        </div>
      </div>

      {/* History Section */}
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <History className="w-6 h-6 text-texte-discret" />
          <h2 className="text-xl font-bold text-texte">Historique de mes analyses</h2>
        </div>

        {loadingHistory ? (
          <div className="flex justify-center py-10">
            <LoadingSpinner />
          </div>
        ) : history.length === 0 ? (
          <div className="p-10 text-center bg-surface rounded-[2.5rem] border border-bordure">
            <p className="text-texte-discret text-sm">Aucun historique d'analyse disponible.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {history.map((diag) => (
              <div key={diag.id} className="p-6 bg-surface border border-bordure rounded-[2rem] space-y-4 hover:shadow-sm transition-all group">
                <div className="flex items-start justify-between">
                  <div className="p-2 bg-surface-alt rounded-xl text-texte-discret"><Clock className="w-4 h-4" /></div>
                  <span className="text-[10px] font-bold text-texte-discret uppercase tracking-widest">
                    {new Date(diag.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-texte-discret font-medium line-clamp-2 italic mb-2">"{diag.symptomes}"</p>
                  <h4 className="font-bold text-texte">{diag.recommendation || "Analyse en attente"}</h4>
                </div>
                <button 
                  onClick={() => {
                    const parsed = typeof diag.analyseia === 'string' ? JSON.parse(diag.analyseia) : diag.analyseia;
                    setResult(parsed);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-xs font-bold text-texte-action hover:text-texte-action transition-colors flex items-center gap-1"
                >
                  Voir les détails <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
