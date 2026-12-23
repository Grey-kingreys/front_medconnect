"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/set-state-in-effect, @typescript-eslint/no-explicit-any, react/no-unescaped-entities */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast, messageErreurPour } from "@/hooks/useToast";
import { 
  Calendar, 
  Clock, 
  User, 
  MapPin, 
  Plus, 
  ChevronRight, 
  Loader2, 
  AlertCircle,
  CheckCircle2,
  X,
  Building2,
  Filter,
  Search
} from "lucide-react";
import { getRendezVous, RendezVous, updateRendezVousStatus, validerRendezVous, refuserRendezVous } from "@/lib/api_carnet";
import DoctorAddRecordModal from "@/components/DoctorAddRecordModal";

// Libellés + couleurs des statuts de RDV.
const STATUS_META: Record<string, { label: string; cls: string }> = {
  PROGRAMME: { label: "Programmé", cls: "bg-action-soft text-texte-action" },
  CONFIRME: { label: "Confirmé", cls: "bg-succes-soft text-succes-texte" },
  EN_ATTENTE: { label: "En attente", cls: "bg-attention-soft text-attention-texte" },
  REFUSE: { label: "Refusé", cls: "bg-danger-soft text-danger" },
  ANNULE: { label: "Annulé", cls: "bg-danger-soft text-danger" },
  TERMINE: { label: "Terminé", cls: "bg-surface-alt text-texte-discret" },
};

export default function RendezVousPage() {
  const { user } = useAuth();
  const { notifier } = useToast();
  const [appointments, setAppointments] = useState<RendezVous[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Vue « personnel de structure » (voit les patients + peut créer un RDV) : inclut l'accueil.
  const isStaff = ["MEDECIN", "STRUCTURE_ADMIN", "ACCUEIL"].includes(user?.role ?? "");
  // Actions cliniques sur un RDV (confirmer / annuler / terminer).
  const canAct = ["MEDECIN", "STRUCTURE_ADMIN"].includes(user?.role ?? "");
  // Valider / refuser une proposition en attente : réservé au médecin (permission rendezvous:write).
  const canRespond = user?.role === "MEDECIN";

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getRendezVous();
      setAppointments(res.data);
    } catch (err: any) {
      setError("Impossible de charger vos rendez-vous.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      await updateRendezVousStatus(id, status);
      fetchData();
    } catch (err) {
      notifier(messageErreurPour(err, "Le rendez-vous n'a pas pu être mis à jour. Vérifiez votre connexion puis réessayez."), "erreur");
    }
  };

  const handleRespond = async (id: string, decision: "valider" | "refuser") => {
    try {
      await (decision === "valider" ? validerRendezVous(id) : refuserRendezVous(id));
      fetchData();
    } catch (err: any) {
      notifier(messageErreurPour(err, "Votre décision sur ce rendez-vous n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez."), "erreur");
    }
  };

  const filtered = appointments.filter(a => 
    (a.patient?.nom || "").toLowerCase().includes(search.toLowerCase()) ||
    (a.medecin?.nom || "").toLowerCase().includes(search.toLowerCase()) ||
    a.motif.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <LoadingSpinner />
        <p className="text-texte-discret animate-pulse">Chargement de vos rendez-vous...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-texte tracking-tight">
            Mes Rendez-vous
          </h1>
          <p className="text-texte-discret text-sm mt-1">Gérez vos consultations programmées et votre agenda.</p>
        </div>
        
        <div className="flex items-center gap-3">
          {isStaff && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-5 py-3 bg-action hover:bg-action-hover text-on-action rounded-2xl font-bold text-sm shadow-sm transition-all active:scale-95 whitespace-nowrap"
            >
              <Plus className="w-5 h-5" />
              Nouveau Rendez-vous
            </button>
          )}
          <div className="relative flex-1 sm:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
            <input 
              type="text" 
              placeholder="Rechercher un RDV..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-surface border border-bordure rounded-2xl text-sm focus:outline-none focus:border-action transition-all shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* Stats/Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-surface border border-bordure rounded-3xl shadow-sm">
           <p className="text-[10px] font-black text-texte-discret uppercase tracking-[0.2em] mb-2">Aujourd&apos;hui</p>
           <p className="text-3xl font-black text-texte">
             {appointments.filter(a => new Date(a.date).toDateString() === new Date().toDateString()).length}
           </p>
        </div>
        <div className="p-6 bg-surface border border-bordure rounded-3xl shadow-sm">
           <p className="text-[10px] font-black text-texte-discret uppercase tracking-[0.2em] mb-2">À venir</p>
           <p className="text-3xl font-black text-texte-action">
             {appointments.filter(a => new Date(a.date) > new Date() && a.status === 'PROGRAMME').length}
           </p>
        </div>
        <div className="p-6 bg-surface border border-bordure rounded-3xl shadow-sm">
           <p className="text-[10px] font-black text-texte-discret uppercase tracking-[0.2em] mb-2">Terminés</p>
           <p className="text-3xl font-black text-succes-texte">
             {appointments.filter(a => a.status === 'TERMINE').length}
           </p>
        </div>
      </div>

      {/* Appointments List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-surface border border-dashed border-bordure rounded-[2.5rem] p-20 text-center">
            <Calendar className="w-12 h-12 text-texte-discret mx-auto mb-4" />
            <p className="text-texte-discret font-medium">Aucun rendez-vous trouvé.</p>
          </div>
        ) : (
          filtered.map((a) => (
            <div key={a.id} className="group bg-surface border border-bordure rounded-3xl p-6 hover:shadow-sm hover:border-action/30 transition-all">
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                {/* Date/Time Block */}
                <div className="flex items-center gap-4 min-w-[150px]">
                   <div className="w-14 h-14 rounded-2xl bg-action-soft border border-action/20 flex flex-col items-center justify-center text-texte-action">
                      <span className="text-lg font-black leading-none">{new Date(a.date).getDate()}</span>
                      <span className="text-[10px] font-bold uppercase mt-1">{new Date(a.date).toLocaleDateString('fr-FR', { month: 'short' })}</span>
                   </div>
                   <div>
                      <p className="text-sm font-black text-texte">{new Date(a.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                      <p className="text-[10px] text-texte-discret font-bold uppercase tracking-widest">{new Date(a.date).toLocaleDateString('fr-FR', { weekday: 'long' })}</p>
                   </div>
                </div>

                {/* Info Block */}
                <div className="flex-1 space-y-2">
                   <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${STATUS_META[a.status]?.cls ?? 'bg-surface-alt text-texte-discret'}`}>
                        {STATUS_META[a.status]?.label ?? a.status}
                      </span>
                      <h3 className="font-bold text-texte">{a.motif}</h3>
                   </div>
                   <div className="flex flex-wrap gap-4 text-xs text-texte-discret">
                      <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> {isStaff ? `${a.patient?.prenom} ${a.patient?.nom}` : (a.medecin ? `Dr. ${a.medecin.prenom} ${a.medecin.nom}` : "Médecin à définir")}</span>
                      {a.structure && <span className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> {a.structure.nom}</span>}
                   </div>
                </div>

                {/* Actions Block */}
                <div className="flex items-center gap-2">
                   {canRespond && a.status === 'EN_ATTENTE' && (
                     <>
                       <button
                         onClick={() => handleRespond(a.id, 'valider')}
                         className="px-4 py-2 bg-succes-soft text-succes-texte hover:bg-action hover:text-on-action rounded-xl text-xs font-bold transition-all shadow-sm"
                         title="Prendre en charge / valider"
                       >
                         Valider
                       </button>
                       <button
                         onClick={() => handleRespond(a.id, 'refuser')}
                         className="px-4 py-2 bg-danger-soft text-danger hover:bg-danger-fond-hover hover:text-on-action rounded-xl text-xs font-bold transition-all shadow-sm"
                         title="Refuser"
                       >
                         Refuser
                       </button>
                     </>
                   )}
                   {canAct && a.status === 'PROGRAMME' && (
                     <>
                       <button
                         onClick={() => handleStatusUpdate(a.id, 'CONFIRME')}
                         className="p-2 bg-succes-soft text-succes-texte hover:bg-action hover:text-on-action rounded-xl transition-all shadow-sm"
                         title="Confirmer"
                       >
                         <CheckCircle2 className="w-5 h-5" />
                       </button>
                       <button
                         onClick={() => handleStatusUpdate(a.id, 'ANNULE')}
                         className="p-2 bg-danger-soft text-danger hover:bg-danger-fond-hover hover:text-on-action rounded-xl transition-all shadow-sm"
                         title="Annuler"
                       >
                         <X className="w-5 h-5" />
                       </button>
                     </>
                   )}
                   {canAct && a.status === 'CONFIRME' && (
                     <button 
                       onClick={() => handleStatusUpdate(a.id, 'TERMINE')}
                       className="px-4 py-2 bg-action text-on-action hover:bg-action-hover rounded-xl text-xs font-bold transition-all shadow-sm"
                     >
                       Marquer comme terminé
                     </button>
                   )}
                </div>
              </div>
              {a.notes && (
                <div className="mt-4 p-4 bg-surface-alt rounded-2xl border border-bordure">
                   <p className="text-xs text-texte-discret italic">"{a.notes}"</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <DoctorAddRecordModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        type="rendezvous" 
        onSuccess={fetchData} 
      />
    </div>
  );
}
