"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect, react/no-unescaped-entities */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { 
  ShieldCheck, 
  Calendar, 
  Plus, 
  ChevronRight, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  User, 
  Syringe,
  Info,
  Clock,
  Search,
  X
} from "lucide-react";
import { getVaccinations, Vaccination } from "@/lib/api_carnet";
import DoctorAddRecordModal from "@/components/DoctorAddRecordModal";

export default function VaccinationsPage() {
  const { user } = useAuth();
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedVaccination, setSelectedVaccination] = useState<Vaccination | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const isDoctor = user?.role === "MEDECIN" || user?.role === "STRUCTURE_ADMIN";

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getVaccinations();
      setVaccinations(res.data);
    } catch (err: any) {
      setError("Impossible de charger votre carnet vaccinal.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = vaccinations.filter(v => 
    v.vaccin.toLowerCase().includes(search.toLowerCase()) ||
    (v.administrePar || "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <LoadingSpinner />
        <p className="text-texte-discret animate-pulse">Chargement de votre carnet vaccinal...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-20">
      {/* Header */}
      <div className="relative overflow-hidden rounded-[2.5rem] bg-action p-8 sm:p-12 text-on-action shadow-sm">
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-action-hover border border-action-hover">
              <ShieldCheck className="w-4 h-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">Protection Santé</span>
            </div>
            <h1 className="text-4xl font-black tracking-tight">Mon Carnet Vaccinal</h1>
            <p className="text-on-action max-w-md text-sm leading-relaxed">Suivez vos vaccinations, rappels et protégez-vous efficacement contre les maladies infectieuses.</p>
          </div>
          <div className="bg-action-hover border border-action-hover p-6 rounded-3xl text-center min-w-[160px]">
             <p className="text-3xl font-black mb-1">{vaccinations.length}</p>
             <p className="text-[10px] font-bold uppercase text-on-action tracking-widest">Vaccins enregistrés</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left: Next Rappels */}
        <div className="space-y-6">
           <div className="bg-surface border border-bordure rounded-[2rem] p-8 shadow-sm">
              <h3 className="text-sm font-black text-texte-discret uppercase tracking-widest mb-6 flex items-center gap-2">
                <Clock className="w-4 h-4 text-texte-action" /> Prochains Rappels
              </h3>
              
              <div className="space-y-4">
                {vaccinations.filter(v => v.prochainRappel && new Date(v.prochainRappel) > new Date()).length === 0 ? (
                  <p className="text-xs text-texte-discret italic text-center py-4">Aucun rappel prévu prochainement.</p>
                ) : (
                  vaccinations.filter(v => v.prochainRappel && new Date(v.prochainRappel) > new Date()).map((v, i) => (
                    <div key={i} className="flex items-center gap-4 p-4 bg-action-soft border border-bordure rounded-2xl">
                      <div className="w-10 h-10 rounded-xl bg-action text-on-action flex items-center justify-center shrink-0 shadow-sm "><Calendar className="w-5 h-5" /></div>
                      <div>
                        <p className="text-sm font-bold text-texte ">{v.vaccin}</p>
                        <p className="text-[10px] text-texte-action font-bold uppercase tracking-widest">{new Date(v.prochainRappel!).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
           </div>

           <div className="p-6 bg-action rounded-[2rem] border border-bordure text-on-action space-y-4 relative overflow-hidden group">
              <Info className="absolute -right-2 -bottom-2 w-20 h-20 text-on-action group-hover:scale-110 transition-transform" />
              <h4 className="text-sm font-bold flex items-center gap-2 text-on-action"><Syringe className="w-4 h-4" /> Bon à savoir</h4>
              <p className="text-xs text-on-action leading-relaxed">Pensez à prendre en photo votre carnet de santé papier pour avoir toujours une preuve numérique de vos vaccinations.</p>
           </div>
        </div>

        {/* Right: History & Details */}
        <div className={`lg:col-span-2 space-y-6 ${selectedVaccination ? 'lg:col-span-1' : 'lg:col-span-2'}`}>
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
              <input 
                type="text" 
                placeholder="Rechercher un vaccin..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-surface border border-bordure rounded-2xl text-sm focus:outline-none focus:border-action transition-all shadow-sm"
              />
            </div>
            {isDoctor && (
              <button 
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2 px-6 py-3 bg-action hover:bg-action-hover text-on-action rounded-2xl text-sm font-bold shadow-sm transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" /> Ajouter
              </button>
            )}
          </div>

          <div className="space-y-4">
            {filtered.length === 0 ? (
              <div className="py-20 text-center bg-surface rounded-[2.5rem] border border-dashed border-bordure ">
                 <ShieldCheck className="w-12 h-12 text-texte-discret mx-auto mb-4" />
                 <p className="text-texte-discret font-medium">Votre historique vaccinal est vide.</p>
              </div>
            ) : (
              filtered.map((v) => (
                <div 
                  key={v.id} 
                  onClick={() => setSelectedVaccination(v)}
                  className={`group bg-surface border transition-all shadow-sm rounded-[1.5rem] p-6 cursor-pointer ${selectedVaccination?.id === v.id ? 'border-action shadow-sm' : 'border-bordure hover:border-action'}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center border transition-colors ${selectedVaccination?.id === v.id ? 'bg-action text-on-action border-action' : 'bg-surface-alt text-texte-discret border-bordure group-hover:bg-action-soft group-hover:text-texte-action'}`}>
                      <span className="text-[10px] font-black leading-none">{new Date(v.dateVaccin).getFullYear()}</span>
                      <span className="text-base font-black leading-none mt-0.5">{new Date(v.dateVaccin).getDate()}</span>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                       <h4 className="text-base font-bold text-texte truncate">{v.vaccin}</h4>
                       <p className="text-[10px] text-texte-discret truncate">{v.administrePar || "Non renseigné"}</p>
                    </div>

                    <ChevronRight className={`w-4 h-4 transition-transform ${selectedVaccination?.id === v.id ? 'translate-x-1 text-texte-action' : 'text-texte-discret'}`} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Detail Column */}
        {selectedVaccination && (
          <div className="lg:col-span-1 animate-slide-up sticky top-8">
            <div className="bg-surface border border-bordure rounded-[2.5rem] overflow-hidden shadow-sm">
              <div className="p-8 bg-action text-on-action relative">
                <button onClick={() => setSelectedVaccination(null)} className="absolute top-4 right-4 p-2 hover:bg-action-hover rounded-full transition-colors"><X className="w-5 h-5" /></button>
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-action-hover flex items-center justify-center border border-action-hover"><Syringe className="w-6 h-6" /></div>
                  <div>
                    <h3 className="text-2xl font-black">{selectedVaccination.vaccin}</h3>
                    <p className="text-on-action text-xs font-bold uppercase tracking-widest mt-1">Détails de vaccination</p>
                  </div>
                </div>
              </div>
              
              <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-surface-alt rounded-2xl border border-bordure ">
                    <p className="text-[10px] font-bold text-texte-discret uppercase mb-1">Date</p>
                    <p className="text-sm font-bold text-texte ">{new Date(selectedVaccination.dateVaccin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  </div>
                  <div className="p-4 bg-surface-alt rounded-2xl border border-bordure ">
                    <p className="text-[10px] font-bold text-texte-discret uppercase mb-1">Lot</p>
                    <p className="text-sm font-bold text-texte font-mono uppercase">{selectedVaccination.lotNumero || "Non renseigné"}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] font-bold text-texte-discret uppercase ml-1">Administré par</p>
                  <div className="flex items-center gap-3 p-4 bg-surface-alt rounded-2xl border border-bordure ">
                    <div className="w-8 h-8 rounded-lg bg-action-soft flex items-center justify-center text-texte-action"><User className="w-4 h-4" /></div>
                    <p className="text-sm font-bold text-texte ">{selectedVaccination.administrePar || "Non renseigné"}</p>
                  </div>
                </div>

                {selectedVaccination.prochainRappel && (
                  <div className="p-4 bg-attention-soft border border-bordure rounded-2xl">
                    <div className="flex items-center gap-2 text-attention-texte mb-1">
                      <Clock className="w-4 h-4" />
                      <p className="text-[10px] font-black uppercase tracking-widest">Prochain Rappel</p>
                    </div>
                    <p className="text-sm font-black text-texte pl-6">
                      {new Date(selectedVaccination.prochainRappel).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                )}

                {selectedVaccination.notes && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold text-texte-discret uppercase ml-1">Notes & Observations</p>
                    <div className="p-4 bg-surface-alt rounded-2xl border border-bordure ">
                      <p className="text-sm text-texte-discret italic">"{selectedVaccination.notes}"</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
