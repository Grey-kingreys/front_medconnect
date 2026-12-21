"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect, react/no-unescaped-entities */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { 
  Stethoscope, 
  Calendar, 
  Search, 
  Filter, 
  Building2, 
  ChevronRight, 
  FileText, 
  ClipboardList, 
  Loader2, 
  Activity,
  AlertCircle,
  X,
  Plus
} from "lucide-react";
import { getConsultations, Consultation } from "@/lib/api_carnet";
import Link from "next/link";
import DoctorAddRecordModal from "@/components/DoctorAddRecordModal";

export default function ConsultationsPage() {
  const { user } = useAuth();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedConsultation, setSelectedConsultation] = useState<Consultation | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const isDoctor = user?.role === "MEDECIN" || user?.role === "STRUCTURE_ADMIN";

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getConsultations();
      setConsultations(res.data);
    } catch (err: any) {
      setError("Impossible de charger l'historique des consultations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = consultations.filter(c => 
    c.motif.toLowerCase().includes(search.toLowerCase()) ||
    (c.diagnostic || "").toLowerCase().includes(search.toLowerCase()) ||
    (c.medecinNom || "").toLowerCase().includes(search.toLowerCase()) ||
    (c.structure?.nom || "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <LoadingSpinner />
        <p className="text-texte-discret animate-pulse">Chargement de vos consultations...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-texte tracking-tight">
            {isDoctor ? "Mes Consultations Rédigées" : "Mes Consultations"}
          </h1>
          <p className="text-texte-discret text-sm mt-1">
            {isDoctor
              ? "Historique des consultations que vous avez enregistrées pour vos patients."
              : "Historique complet de vos visites médicales et diagnostics."}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {isDoctor && (
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-5 py-3 bg-action hover:bg-action-hover text-on-action rounded-2xl font-bold text-sm shadow-sm transition-all active:scale-95 whitespace-nowrap"
            >
              <Plus className="w-5 h-5" />
              Nouvelle Consultation
            </button>
          )}
          <div className="relative flex-1 sm:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
            <input 
              type="text" 
              placeholder="Rechercher un motif, médecin..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-surface border border-bordure rounded-2xl text-sm focus:outline-none focus:border-action transition-all shadow-sm"
            />
          </div>
          <button className="p-3 bg-surface border border-bordure rounded-2xl text-texte-discret hover:text-texte-action transition-colors shadow-sm">
            <Filter className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* List of Consultations */}
        <div className={`space-y-4 ${selectedConsultation ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
          {filtered.length === 0 ? (
            <div className="bg-surface border border-dashed border-bordure rounded-[2rem] p-12 text-center">
              <div className="w-16 h-16 rounded-full bg-surface-alt flex items-center justify-center mx-auto mb-4">
                <Stethoscope className="w-8 h-8 text-texte-discret" />
              </div>
              <p className="text-texte-discret font-medium">Aucune consultation trouvée.</p>
            </div>
          ) : (
            filtered.map((c) => (
              <div 
                key={c.id}
                onClick={() => setSelectedConsultation(c)}
                className={`group relative bg-surface border transition-all duration-300 rounded-[1.5rem] p-5 cursor-pointer hover:shadow-sm ${selectedConsultation?.id === c.id ? 'border-action shadow-sm' : 'border-bordure hover:border-action'}`}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${selectedConsultation?.id === c.id ? 'bg-action text-on-action' : 'bg-surface-alt text-texte-discret group-hover:bg-action-soft group-hover:text-texte-action'}`}>
                    <Calendar className="w-6 h-6" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="text-xs font-bold text-texte-action uppercase tracking-wider">
                        {new Date(c.dateConsultation).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                      <span className="text-[10px] text-texte-discret flex items-center gap-1">
                        {new Date(c.dateConsultation).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-texte truncate mb-1">{c.motif}</h3>
                    <div className="flex items-center gap-3 text-xs text-texte-discret">
                      {isDoctor && c.patientNom ? (
                        <span className="flex items-center gap-1.5"><FileText className="w-3 h-3" /> Patient : {c.patientNom}</span>
                      ) : (
                        <span className="flex items-center gap-1.5"><Stethoscope className="w-3 h-3" /> {c.medecinNom || "Médecin non renseigné"}</span>
                      )}
                      {c.structure && <span className="flex items-center gap-1.5"><Building2 className="w-3 h-3" /> {c.structure.nom}</span>}
                    </div>
                  </div>
                  
                  <div className="flex items-center self-center">
                    <ChevronRight className={`w-5 h-5 transition-transform duration-300 ${selectedConsultation?.id === c.id ? 'translate-x-1 text-texte-action' : 'text-texte-discret group-hover:translate-x-1'}`} />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Details View */}
        {selectedConsultation && (
          <div className="lg:col-span-7 animate-slide-up sticky top-8">
            <div className="bg-surface border border-bordure rounded-[2.5rem] overflow-hidden shadow-sm">
              {/* Top Bar */}
              <div className="p-6 bg-surface-alt border-b border-bordure flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-action text-on-action flex items-center justify-center"><FileText className="w-5 h-5" /></div>
                  <h2 className="font-bold text-texte ">Détails Consultation</h2>
                </div>
                <button 
                  onClick={() => setSelectedConsultation(null)}
                  className="p-2 hover:bg-surface-alt rounded-xl transition-colors"
                >
                  <X className="w-5 h-5 text-texte-discret" />
                </button>
              </div>

              {/* Content */}
              <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto scrollbar-thin">
                
                {/* Header Info */}
                <div className="space-y-4">
                  <div className="flex flex-col gap-1">
                    <p className="text-xs font-black text-texte-discret uppercase tracking-widest">Motif de visite</p>
                    <h3 className="text-2xl font-black text-texte leading-tight">{selectedConsultation.motif}</h3>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-surface-alt rounded-2xl border border-bordure ">
                      <p className="text-[10px] font-bold text-texte-discret uppercase mb-1">Médecin</p>
                      <p className="text-sm font-bold text-texte ">
                        {selectedConsultation.medecinNom || "Non renseigné"}
                      </p>
                    </div>
                    <div className="p-4 bg-surface-alt rounded-2xl border border-bordure ">
                      <p className="text-[10px] font-bold text-texte-discret uppercase mb-1">Établissement</p>
                      <p className="text-sm font-bold text-texte ">{selectedConsultation.structure?.nom || "Non renseigné"}</p>
                    </div>
                  </div>
                </div>

                {/* Diagnostic */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-texte-action">
                    <Activity className="w-4 h-4" />
                    <h4 className="text-xs font-black uppercase tracking-widest">Diagnostic</h4>
                  </div>
                  <div className="p-6 bg-action-soft border border-bordure rounded-3xl">
                    <p className="text-texte text-sm leading-relaxed whitespace-pre-wrap">
                      {selectedConsultation.diagnostic || "Aucun diagnostic spécifié pour cette consultation."}
                    </p>
                  </div>
                </div>

                {/* Notes */}
                {selectedConsultation.notes && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-attention-texte">
                      <ClipboardList className="w-4 h-4" />
                      <h4 className="text-xs font-black uppercase tracking-widest">Notes médicales</h4>
                    </div>
                    <p className="text-texte-discret text-sm italic leading-relaxed pl-6 border-l-2 border-bordure ">
                      "{selectedConsultation.notes}"
                    </p>
                  </div>
                )}

                {/* Links to prescriptions/analysis */}
                <div className="pt-4 space-y-3">
                  {selectedConsultation.ordonnances && selectedConsultation.ordonnances.length > 0 ? (
                    <>
                      <h4 className="text-xs font-black uppercase tracking-widest text-texte-discret">Ordonnances liées</h4>
                      {selectedConsultation.ordonnances.map((ord: any) => (
                        <Link 
                          key={ord.id}
                          href="/dashboard/ordonnances"
                          className="flex items-center justify-between p-4 bg-action-soft hover:bg-action-soft border border-bordure rounded-2xl transition-all group"
                        >
                          <div className="flex items-center gap-3 text-texte-action">
                            <ClipboardList className="w-5 h-5" />
                            <div>
                              <p className="text-sm font-bold">Ordonnance du {new Date(ord.dateEmission).toLocaleDateString('fr-FR')}</p>
                              <p className="text-[10px] opacity-70">Par {ord.medecinNom || "Médecin non renseigné"}</p>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-texte-action group-hover:translate-x-1 transition-transform" />
                        </Link>
                      ))}
                    </>
                  ) : (
                    <div className="p-4 bg-surface-alt rounded-2xl border border-dashed border-bordure text-center">
                      <p className="text-xs text-texte-discret italic">Aucune ordonnance liée à cette consultation.</p>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Footer Actions */}
              <div className="p-6 bg-surface-alt border-t border-bordure flex gap-3">
                <button className="flex-1 py-3 bg-surface border border-bordure rounded-xl text-sm font-bold text-texte-discret hover:bg-surface-alt transition-all">Télécharger PDF</button>
                <button className="flex-1 py-3 bg-action text-on-action rounded-xl text-sm font-bold shadow-sm hover:bg-action-hover transition-all">Partager</button>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <DoctorAddRecordModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        type="consultation" 
        onSuccess={fetchData} 
      />
    </div>
  );
}
