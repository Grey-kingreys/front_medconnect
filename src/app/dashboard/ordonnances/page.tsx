"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect, react/no-unescaped-entities */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { 
  ClipboardList, 
  Calendar, 
  Search, 
  Pill, 
  User, 
  ChevronRight, 
  Download, 
  Eye, 
  Loader2, 
  AlertCircle,
  X,
  FileText,
  Clock,
  Printer,
  Plus
} from "lucide-react";
import { getOrdonnances, Ordonnance } from "@/lib/api_carnet";
import { openStoredFile } from "@/lib/api_storage";
import DoctorAddRecordModal from "@/components/DoctorAddRecordModal";
import { lireMedicaments } from "@/lib/medicaments_ordonnance";

export default function OrdonnancesPage() {
  const { user } = useAuth();
  const [ordonnances, setOrdonnances] = useState<Ordonnance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedOrdonnance, setSelectedOrdonnance] = useState<Ordonnance | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanError, setScanError] = useState("");

  const openScan = async (id: string) => {
    setScanError(""); setScanBusy(true);
    try { await openStoredFile(id); }
    catch { setScanError("Impossible d'ouvrir l'ordonnance scannée."); }
    finally { setScanBusy(false); }
  };

  const isDoctor = user?.role === "MEDECIN" || user?.role === "STRUCTURE_ADMIN";

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getOrdonnances();
      setOrdonnances(res.data);
    } catch (err: any) {
      setError("Impossible de charger vos ordonnances.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = ordonnances.filter(o => 
    (o.medecinNom || "").toLowerCase().includes(search.toLowerCase()) ||
    lireMedicaments(o.medicaments).some((m) => m.nom.toLowerCase().includes(search.toLowerCase())) ||
    (o.notes || "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <LoadingSpinner />
        <p className="text-texte-discret animate-pulse">Chargement de vos ordonnances...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-texte tracking-tight">
            Mes Ordonnances
          </h1>
          <p className="text-texte-discret text-sm mt-1">Consultez et gérez vos prescriptions médicales.</p>
        </div>
        
        <div className="flex items-center gap-3">
          {isDoctor && (
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-5 py-3 bg-action hover:bg-action-hover text-on-action rounded-2xl font-bold text-sm transition-all active:scale-95 whitespace-nowrap"
            >
              <Plus className="w-5 h-5" />
              Nouvelle Ordonnance
            </button>
          )}
          <div className="relative flex-1 sm:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
            <input 
              type="text" 
              placeholder="Rechercher un médicament, médecin..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-surface border border-bordure rounded-2xl text-sm focus:outline-none focus:border-action transition-all shadow-sm"
            />
          </div>
        </div>
      </div>
      
      <DoctorAddRecordModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        type="ordonnance" 
        onSuccess={fetchData} 
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* List Column */}
        <div className={`space-y-4 ${selectedOrdonnance ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
          {filtered.length === 0 ? (
            <div className="bg-surface border border-dashed border-bordure rounded-[2.5rem] p-16 text-center">
              <ClipboardList className="w-12 h-12 text-texte-discret mx-auto mb-4" />
              <p className="text-texte-discret font-medium">Aucune ordonnance trouvée.</p>
            </div>
          ) : (
            filtered.map((o) => {
              const meds = lireMedicaments(o.medicaments);
              const isExpired = o.dateExpiration && new Date(o.dateExpiration) < new Date();
              
              return (
                <div 
                  key={o.id}
                  onClick={() => setSelectedOrdonnance(o)}
                  className={`group bg-surface border transition-all duration-300 rounded-3xl p-5 cursor-pointer ${selectedOrdonnance?.id === o.id ? 'border-action' : 'border-bordure hover:border-action shadow-sm'}`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${selectedOrdonnance?.id === o.id ? 'bg-action text-on-action' : 'bg-action-soft text-texte-action group-hover:bg-action-soft'}`}>
                      <FileText className="w-6 h-6" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-black text-texte-action uppercase tracking-widest">
                          {new Date(o.dateEmission).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                        {isExpired && <span className="px-2 py-0.5 bg-danger-soft text-danger text-[10px] font-bold rounded-full">Expirée</span>}
                      </div>
                      <h3 className="text-base font-bold text-texte truncate">Ordonnance • {o.medecinNom || "Médecin non renseigné"}</h3>
                      <p className="text-xs text-texte-discret mt-1 truncate">
                        {meds.map(m => m.nom).join(', ')}
                      </p>
                    </div>
                    
                    <div className="self-center">
                      <ChevronRight className={`w-5 h-5 transition-transform ${selectedOrdonnance?.id === o.id ? 'translate-x-1 text-texte-action' : 'text-texte-discret'}`} />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Detail Column */}
        {selectedOrdonnance && (
          <div className="lg:col-span-7 animate-slide-up sticky top-8">
            <div className="bg-surface border border-bordure rounded-[2.5rem] overflow-hidden">
              
              {/* Header */}
              <div className="p-8 bg-action text-on-action relative overflow-hidden">
                <div className="relative flex items-start justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl border border-on-action"><ClipboardList className="w-5 h-5" /></div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-on-action">
                          {selectedOrdonnance.consultation?.structure?.nom || "Prescription Médicale"}
                        </p>
                        <p className="text-xl font-black">
                          {selectedOrdonnance.medecinNom || "Médecin non renseigné"}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-6">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-on-action mb-1">Date d&apos;émission</p>
                        <p className="text-sm font-bold">{new Date(selectedOrdonnance.dateEmission).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                      </div>
                      {selectedOrdonnance.dateExpiration && (
                        <div>
                          <p className="text-[10px] font-bold uppercase text-on-action mb-1">Expire le</p>
                          <p className="text-sm font-bold">{new Date(selectedOrdonnance.dateExpiration).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <button onClick={() => setSelectedOrdonnance(null)} className="p-2 hover:bg-surface rounded-full transition-colors"><X className="w-6 h-6" /></button>
                </div>
              </div>

              {/* Body */}
              <div className="p-8 space-y-8 max-h-[60vh] overflow-y-auto scrollbar-thin">
                
                {/* Medicaments List */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-texte-action">
                    <Pill className="w-4 h-4" />
                    <h4 className="text-xs font-black uppercase tracking-widest">Traitements prescrits</h4>
                  </div>
                  
                  <div className="space-y-3">
                    {lireMedicaments(selectedOrdonnance.medicaments).length === 0 && (
                      <p className="text-sm text-texte-discret">Aucun médicament renseigné sur cette ordonnance.</p>
                    )}
                    {lireMedicaments(selectedOrdonnance.medicaments).map((m, i) => (
                      <div key={i} className="p-5 bg-surface-alt border border-bordure rounded-3xl group hover:border-action transition-colors">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h5 className="text-lg font-black text-texte group-hover:text-texte-action transition-colors">{m.nom}</h5>
                          {m.dosage && <span className="px-3 py-1 bg-action-soft text-texte-action text-[10px] font-black rounded-full border border-action">{m.dosage}</span>}
                        </div>
                        {m.duree && (
                          <div className="flex gap-4 text-xs text-texte-discret">
                            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Pendant {m.duree}</span>
                          </div>
                        )}
                        {m.instructions && (
                          <div className="mt-3 pt-3 border-t border-bordure">
                            <p className="text-xs text-texte-discret leading-relaxed italic">&laquo;&nbsp;{m.instructions}&nbsp;&raquo;</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                {selectedOrdonnance.notes && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-texte-discret">Notes du médecin</h4>
                    <p className="text-sm text-texte-discret leading-relaxed">{selectedOrdonnance.notes}</p>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="p-6 bg-surface-alt border-t border-bordure">
                <div className="flex gap-3">
                  <button className="flex-1 py-4 flex items-center justify-center gap-2 bg-surface border border-bordure rounded-2xl text-sm font-bold text-texte-discret transition-all">
                    <Printer className="w-4 h-4" /> Imprimer
                  </button>
                  {selectedOrdonnance.scanFileId ? (
                    <button
                      onClick={() => openScan(selectedOrdonnance.scanFileId!)}
                      disabled={scanBusy}
                      className="flex-1 py-4 flex items-center justify-center gap-2 bg-action text-on-action rounded-2xl text-sm font-bold hover:bg-action-hover transition-all disabled:opacity-60"
                    >
                      {scanBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      Ouvrir le scan
                    </button>
                  ) : (
                    <div className="flex-1 py-4 flex items-center justify-center gap-2 bg-surface border border-bordure rounded-2xl text-sm font-bold text-texte-discret">
                      Aucun scan joint
                    </div>
                  )}
                </div>
                {scanError && <p role="alert" className="mt-2 text-xs text-danger text-center">{scanError}</p>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
