"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable @typescript-eslint/no-explicit-any, react/no-unescaped-entities, react-hooks/immutability */

import { useState, useEffect } from "react";
import { 
  X, Search, User, ClipboardList, Pill, Syringe, Calendar, 
  Loader2, CheckCircle2, Save, ArrowRight
} from "lucide-react";
import { 
  createConsultation, createOrdonnance, createVaccination, createRendezVous 
} from "@/lib/api_carnet";
import type { LigneMedicament } from "@/lib/api_carnet";
import OrdonnanceMedicamentsInput from "@/components/OrdonnanceMedicamentsInput";
import { useAuth } from "@/hooks/useAuth";
import { useToast, messageErreurPour } from "@/hooks/useToast";
import { getMyPatients, PatientSummary } from "@/lib/api_patients";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "consultation" | "ordonnance" | "vaccin" | "rendezvous";
  onSuccess?: () => void;
}

export default function DoctorAddRecordModal({ isOpen, onClose, type, onSuccess }: ModalProps) {
  const { user: currentUser } = useAuth();
  const [step, setStep] = useState<"select_patient" | "fill_form">("select_patient");
  const [selectedPatient, setSelectedPatient] = useState<PatientSummary | null>(null);
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [search, setSearch] = useState("");
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (isOpen && step === "select_patient") {
      fetchPatients();
    }
  }, [isOpen, step]);

  const fetchPatients = async () => {
    setLoadingPatients(true);
    try {
      const res = await getMyPatients();
      setPatients(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPatients(false);
    }
  };

  const filteredPatients = patients.filter(p => 
    `${p.nom} ${p.prenom}`.toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase())
  );

  const reset = () => {
    setStep("select_patient");
    setSelectedPatient(null);
    setSearch("");
    setSuccess(false);
    setSubmitting(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSuccess = () => {
    setSuccess(true);
    setTimeout(() => {
      onSuccess?.();
      handleClose();
    }, 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-texte/50 " onClick={handleClose} />
      <div className="relative w-full max-w-2xl bg-surface rounded-[2.5rem] shadow-sm border border-bordure overflow-hidden animate-in fade-in zoom-in duration-300 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-8 border-b border-bordure flex items-center justify-between bg-surface-alt shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-action-soft flex items-center justify-center text-texte-action">
              {type === "consultation" && <ClipboardList className="w-6 h-6" />}
              {type === "ordonnance" && <Pill className="w-6 h-6" />}
              {type === "vaccin" && <Syringe className="w-6 h-6" />}
              {type === "rendezvous" && <Calendar className="w-6 h-6" />}
            </div>
            <div>
              <h3 className="text-xl font-black text-texte tracking-tight">
                {type === "consultation" && "Nouvelle Consultation"}
                {type === "ordonnance" && "Nouvelle Ordonnance"}
                {type === "vaccin" && "Enregistrer un Vaccin"}
                {type === "rendezvous" && "Programmer un RDV"}
              </h3>
              <p className="text-xs text-texte-discret font-bold uppercase tracking-widest">
                {step === "select_patient" ? "Étape 1 : Choisir le patient" : `Étape 2 : Détails du document`}
              </p>
            </div>
          </div>
          <button onClick={handleClose} className="p-2 hover:bg-surface-alt rounded-xl transition-colors">
            <X className="w-6 h-6 text-texte-discret" />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
          {success ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-4 animate-in zoom-in">
              <div className="w-20 h-20 bg-succes-soft rounded-full flex items-center justify-center text-succes-texte">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <h3 className="text-2xl font-black text-texte ">Opération Réussie</h3>
              <p className="text-texte-discret">Le dossier du patient a été mis à jour avec succès.</p>
            </div>
          ) : step === "select_patient" ? (
            <div className="space-y-6">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-texte-discret" />
                <input 
                  type="text"
                  placeholder="Rechercher un patient (nom, email...)"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-surface-alt border border-bordure rounded-2xl outline-none focus:ring-2 focus:ring-action/40 transition-all"
                />
              </div>

              {loadingPatients ? (
                <div className="flex flex-col items-center py-10 gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-texte-action" />
                  <p className="text-sm text-texte-discret">Chargement de votre liste de patients...</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {filteredPatients.length === 0 ? (
                    <div className="py-10 text-center border-2 border-dashed border-bordure rounded-3xl">
                      <User className="w-10 h-10 text-texte-discret mx-auto mb-2" />
                      <p className="text-sm text-texte-discret">Aucun patient trouvé.</p>
                    </div>
                  ) : (
                    filteredPatients.map(p => (
                      <button 
                        key={p.id}
                        onClick={() => {
                          setSelectedPatient(p);
                          setStep("fill_form");
                        }}
                        className="flex items-center gap-4 p-4 hover:bg-action-soft border border-bordure rounded-2xl transition-all group text-left"
                      >
                        <div className="w-12 h-12 rounded-xl bg-surface-alt flex items-center justify-center text-texte-discret group-hover:bg-action-soft group-hover:text-on-action transition-colors">
                          <User className="w-6 h-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-texte truncate">{p.prenom} {p.nom}</p>
                          <p className="text-xs text-texte-discret truncate">{p.email}</p>
                        </div>
                        <ArrowRight className="w-5 h-5 text-texte-discret group-hover:text-texte-action group-hover:translate-x-1 transition-all" />
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6 animate-in slide-in-from-right duration-300">
              <div className="flex items-center gap-4 p-4 bg-action-soft border border-bordure rounded-2xl mb-6">
                <div className="w-10 h-10 rounded-lg bg-action text-on-action flex items-center justify-center font-bold">
                  {selectedPatient?.prenom[0]}{selectedPatient?.nom[0]}
                </div>
                <div>
                  <p className="text-xs font-bold text-texte-action uppercase">Patient sélectionné</p>
                  <p className="font-bold text-texte ">{selectedPatient?.prenom} {selectedPatient?.nom}</p>
                </div>
                <button 
                  onClick={() => setStep("select_patient")}
                  className="ml-auto text-xs font-bold text-texte-discret hover:text-texte-action underline"
                >
                  Changer
                </button>
              </div>

              {type === "consultation" && <ConsultationForm patientId={selectedPatient!.id} currentUser={currentUser} onCancel={() => setStep("select_patient")} onFinish={handleSuccess} setSubmitting={setSubmitting} submitting={submitting} />}
              {type === "ordonnance" && <OrdonnanceForm patientId={selectedPatient!.id} currentUser={currentUser} onCancel={() => setStep("select_patient")} onFinish={handleSuccess} setSubmitting={setSubmitting} submitting={submitting} />}
              {type === "vaccin" && <VaccinForm patientId={selectedPatient!.id} currentUser={currentUser} onCancel={() => setStep("select_patient")} onFinish={handleSuccess} setSubmitting={setSubmitting} submitting={submitting} />}
              {type === "rendezvous" && <RendezVousForm patientId={selectedPatient!.id} onCancel={() => setStep("select_patient")} onFinish={handleSuccess} setSubmitting={setSubmitting} submitting={submitting} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Sub-forms (Extracted for readability) ──────────────────────

function ConsultationForm({ patientId, currentUser, onFinish, setSubmitting, submitting }: any) {
  const [form, setForm] = useState({ motif: "", diagnostic: "", notes: "", dateConsultation: new Date().toISOString().split('T')[0] });
  const { notifier } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const medecinNom = `Dr. ${currentUser?.prenom || ""} ${currentUser?.nom || ""}`.trim();
      await createConsultation({ ...form, patientId, medecinNom });
      onFinish();
    } catch (err) {
      notifier(messageErreurPour(err, "La consultation n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez."), "erreur");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1">
        <label className="text-[10px] font-black text-texte-discret uppercase tracking-widest ml-1">Motif</label>
        <textarea required className="w-full p-4 bg-surface-alt border border-bordure rounded-2xl outline-none focus:border-action h-24 resize-none" value={form.motif} onChange={e => setForm({...form, motif: e.target.value})} placeholder="Motif de la consultation..." />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[10px] font-black text-texte-discret uppercase tracking-widest ml-1">Date</label>
          <input type="date" className="w-full p-4 bg-surface-alt border border-bordure rounded-2xl outline-none" value={form.dateConsultation} onChange={e => setForm({...form, dateConsultation: e.target.value})} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-black text-texte-discret uppercase tracking-widest ml-1">Diagnostic</label>
          <input className="w-full p-4 bg-surface-alt border border-bordure rounded-2xl outline-none" value={form.diagnostic} onChange={e => setForm({...form, diagnostic: e.target.value})} placeholder="Diagnostic..." />
        </div>
      </div>
      <div className="space-y-1">
        <label className="text-[10px] font-black text-texte-discret uppercase tracking-widest ml-1">Notes</label>
        <textarea className="w-full p-4 bg-surface-alt border border-bordure rounded-2xl outline-none h-32 resize-none" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="Observations..." />
      </div>
      <button disabled={submitting} className="w-full py-4 bg-action text-on-action rounded-2xl font-black text-xs uppercase tracking-widest shadow-sm hover:bg-action-hover transition-all flex items-center justify-center gap-2">
        {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5" /> Enregistrer la consultation</>}
      </button>
    </form>
  );
}

function OrdonnanceForm({ patientId, currentUser, onFinish, setSubmitting, submitting }: any) {
  const [medicaments, setMedicaments] = useState<LigneMedicament[]>([{ nom: "", dosage: "", duree: "", instructions: "" }]);
  const { notifier } = useToast();
  const [notes, setNotes] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const medecinNom = `Dr. ${currentUser?.prenom || ""} ${currentUser?.nom || ""}`.trim();
      await createOrdonnance({ patientId, medicaments, notes, medecinNom });
      onFinish();
    } catch (err) {
      notifier(messageErreurPour(err, "L'ordonnance n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez."), "erreur");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <OrdonnanceMedicamentsInput value={medicaments} onChange={setMedicaments} />
      <button disabled={submitting} className="w-full py-4 bg-action text-on-action rounded-2xl font-black text-xs uppercase tracking-widest shadow-sm hover:bg-action-hover transition-all flex items-center justify-center gap-2">
        {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5" /> Générer l'ordonnance</>}
      </button>
    </form>
  );
}

function VaccinForm({ patientId, currentUser, onFinish, setSubmitting, submitting }: any) {
  const [form, setForm] = useState({ vaccin: "", dateVaccin: new Date().toISOString().split('T')[0], prochainRappel: "", lotNumero: "", notes: "" });
  const { notifier } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const administrePar = `Dr. ${currentUser?.prenom || ""} ${currentUser?.nom || ""}`.trim();
      // Rappel laissé vide : champ non envoyé (une date est attendue)
      await createVaccination({ ...form, prochainRappel: form.prochainRappel || undefined, patientId, administrePar });
      onFinish();
    } catch (err) {
      notifier(messageErreurPour(err, "La vaccination n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez."), "erreur");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1">
        <label className="text-[10px] font-black text-texte-discret uppercase tracking-widest ml-1">Vaccin</label>
        <input required className="w-full p-4 bg-surface-alt border border-bordure rounded-2xl outline-none" value={form.vaccin} onChange={e => setForm({...form, vaccin: e.target.value})} placeholder="Nom du vaccin..." />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[10px] font-black text-texte-discret uppercase tracking-widest ml-1">Date</label>
          <input type="date" className="w-full p-4 bg-surface-alt border border-bordure rounded-2xl outline-none" value={form.dateVaccin} onChange={e => setForm({...form, dateVaccin: e.target.value})} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-black text-texte-discret uppercase tracking-widest ml-1">Rappel</label>
          <input type="date" className="w-full p-4 bg-surface-alt border border-bordure rounded-2xl outline-none" value={form.prochainRappel} onChange={e => setForm({...form, prochainRappel: e.target.value})} />
        </div>
      </div>
      <button disabled={submitting} className="w-full py-4 bg-action text-on-action rounded-2xl font-black text-xs uppercase tracking-widest shadow-sm hover:bg-action-hover transition-all flex items-center justify-center gap-2">
        {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5" /> Enregistrer le vaccin</>}
      </button>
    </form>
  );
}

function RendezVousForm({ patientId, onFinish, setSubmitting, submitting }: any) {
  const [form, setForm] = useState({ date: "", motif: "", notes: "" });
  const { notifier } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createRendezVous({ ...form, patientId });
      onFinish();
    } catch (err) {
      notifier(messageErreurPour(err, "Le rendez-vous n'a pas pu être programmé. Vérifiez votre connexion puis réessayez."), "erreur");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1">
        <label className="text-[10px] font-black text-texte-discret uppercase tracking-widest ml-1">Motif</label>
        <input required className="w-full p-4 bg-surface-alt border border-bordure rounded-2xl outline-none" value={form.motif} onChange={e => setForm({...form, motif: e.target.value})} placeholder="Motif du rendez-vous..." />
      </div>
      <div className="space-y-1">
        <label className="text-[10px] font-black text-texte-discret uppercase tracking-widest ml-1">Date et Heure</label>
        <input type="datetime-local" required className="w-full p-4 bg-surface-alt border border-bordure rounded-2xl outline-none" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
      </div>
      <button disabled={submitting} className="w-full py-4 bg-action text-on-action rounded-2xl font-black text-xs uppercase tracking-widest shadow-sm hover:bg-action-hover transition-all flex items-center justify-center gap-2">
        {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Calendar className="w-5 h-5" /> Programmer le RDV</>}
      </button>
    </form>
  );
}
