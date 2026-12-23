"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect, react/no-unescaped-entities */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  Activity, AlertCircle, 
  Loader2, ShieldAlert, Droplet, User as UserIcon, Phone,
  ClipboardList, CheckCircle2, ArrowLeft, Plus, Ruler, Scale, Search
} from "lucide-react";
import { getPatientCarnet, PatientCarnet } from "@/lib/api_carnet";
import AddRecordForms from "./components/AddRecordForms";

const calculateAge = (dateNaissance: string): number => {
  const birthDate = new Date(dateNaissance);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};


// Met en minuscules et retire les accents pour une recherche tolérante
const normaliser = (val: unknown): string =>
  String(val ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

type FiltreType = "tout" | "consultations" | "ordonnances" | "analyses" | "vaccinations";

const BLOOD_GROUPS = [
  { value: "A_POSITIF", label: "A+" },
  { value: "A_NEGATIF", label: "A-" },
  { value: "B_POSITIF", label: "B+" },
  { value: "B_NEGATIF", label: "B-" },
  { value: "AB_POSITIF", label: "AB+" },
  { value: "AB_NEGATIF", label: "AB-" },
  { value: "O_POSITIF", label: "O+" },
  { value: "O_NEGATIF", label: "O-" },
  { value: "INCONNU", label: "Inconnu" },
];

export default function PatientCarnetViewPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params.patientId as string;
  
  const [data, setData] = useState<PatientCarnet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recherche, setRecherche] = useState("");
  const [filtreType, setFiltreType] = useState<FiltreType>("tout");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getPatientCarnet(patientId);
      setData(res.data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Erreur lors du chargement du carnet.");
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    if (patientId) fetchData();
  }, [patientId, fetchData]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <LoadingSpinner />
        <p className="text-texte-discret animate-pulse">Chargement du dossier médical...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto mt-10 p-8 bg-danger-soft border border-bordure rounded-3xl text-center">
        <AlertCircle className="w-12 h-12 text-danger mx-auto mb-4" />
        <h3 className="text-lg font-bold text-danger mb-2">Accès refusé ou erreur</h3>
        <p className="text-danger mb-6">{error || "Vous n'avez pas l'autorisation d'accéder à ce carnet médical (vous devez être le médecin traitant)."}</p>
        <button onClick={() => router.back()} className="px-6 py-2 bg-action text-on-action rounded-xl hover:bg-action-hover transition-colors">
          Retour à la liste
        </button>
      </div>
    );
  }

  const safeParse = (val: any) => {
    if (typeof val !== 'string') return val || [];
    try { return JSON.parse(val); } catch { return [val]; }
  };

  const { patient, profil, stats, isMedecinTraitant, consultations, ordonnances, analyses, vaccinations } = data;
  const allergies = safeParse(profil?.allergies) as string[];
  const pathologies = safeParse(profil?.pathologies) as string[];
  const traitements = safeParse(profil?.traitements) as string[];

  // Filtrage côté client sur les données déjà chargées
  const requete = normaliser(recherche.trim());
  const contient = (...champs: unknown[]) =>
    !requete || champs.some((champ) => normaliser(champ).includes(requete));
  const medicamentsTexte = (meds: unknown): string => {
    const liste = safeParse(meds);
    return Array.isArray(liste)
      ? liste.map((m: string | { nom?: string; dosage?: string }) =>(typeof m === "string" ? m : `${m?.nom ?? ""} ${m?.dosage ?? ""}`)).join(" ")
      : "";
  };
  const consultationsFiltrees = consultations.filter((c) =>
    contient(c.motif, c.diagnostic, c.notes, c.medecinNom));
  const ordonnancesFiltrees = ordonnances.filter((o) =>
    contient(medicamentsTexte(o.medicaments), o.notes));
  const analysesFiltrees = analyses.filter((a) =>
    contient(a.typeAnalyse, a.resultats, a.laboratoire, a.notes));
  const vaccinationsFiltrees = vaccinations.filter((v) =>
    contient(v.vaccin, v.notes));

  const filtresDisponibles: { cle: FiltreType; libelle: string; nombre: number }[] = [
    { cle: "tout", libelle: "Tout", nombre: consultationsFiltrees.length + ordonnancesFiltrees.length + analysesFiltrees.length + vaccinationsFiltrees.length },
    { cle: "consultations", libelle: "Consultations", nombre: consultationsFiltrees.length },
    { cle: "ordonnances", libelle: "Ordonnances", nombre: ordonnancesFiltrees.length },
    { cle: "analyses", libelle: "Analyses", nombre: analysesFiltrees.length },
    { cle: "vaccinations", libelle: "Vaccinations", nombre: vaccinationsFiltrees.length },
  ];
  const nombreResultats = filtresDisponibles.find((f) => f.cle === filtreType)?.nombre ?? 0;
  const rechercheActive = requete !== "";
  const voirSection = (cle: Exclude<FiltreType, "tout">, nombre: number) =>
    (filtreType === "tout" || filtreType === cle) && (!rechercheActive || nombre > 0);
  const voirConsultations = voirSection("consultations", consultationsFiltrees.length);
  const voirOrdonnances = voirSection("ordonnances", ordonnancesFiltrees.length);
  const voirVaccinations = voirSection("vaccinations", vaccinationsFiltrees.length);
  const voirAnalyses = voirSection("analyses", analysesFiltrees.length);
  const aucunResultat = rechercheActive && nombreResultats === 0;
  const effacerRecherche = () => {
    setRecherche("");
    setFiltreType("tout");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      <button 
        onClick={() => router.back()}
        className="flex items-center gap-2 text-sm font-bold text-texte-discret hover:text-texte-action transition-colors w-fit"
      >
        <ArrowLeft className="w-4 h-4" /> Retour aux patients
      </button>

      {!isMedecinTraitant && (
        <div className="flex items-center gap-3 p-4 bg-attention-soft border border-bordure rounded-2xl text-attention-texte ">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <p className="text-sm">
            <strong>Accès Structure Médicale :</strong> Vous n'êtes pas le médecin traitant principal de ce patient. 
            L'historique complet est réservé au médecin traitant, mais vous avez accès aux informations essentielles (allergies, profil) et à l'historique lié à votre structure.
          </p>
        </div>
      )}

      {/* Header Profile Section */}
      <div className="relative overflow-hidden rounded-[2.5rem] bg-action p-8 sm:p-12 shadow-sm">
        
        <div className="relative flex flex-col sm:flex-row items-center gap-8">
          {/* Avatar */}
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-[2rem] bg-action-hover border border-action-hover flex items-center justify-center shadow-inner group overflow-hidden">
            <span className="text-4xl sm:text-5xl font-black text-on-action group-hover:scale-110 transition-transform">
              {(patient.prenom?.[0] || "") + (patient.nom?.[0] || "")}
            </span>
          </div>
          
          <div className="flex-1 text-center sm:text-left space-y-2">
            <h1 className="text-3xl sm:text-4xl font-black text-on-action tracking-tight">
              {patient.prenom} {patient.nom}
            </h1>
            <div className="flex flex-wrap justify-center sm:justify-start gap-4 text-on-action text-sm">
              {/* Âge calculé dynamiquement : la date brute n'est jamais affichée */}
              <span className="flex items-center gap-2">
                <Activity className="w-4 h-4" />
                {(profil?.dateNaissance || patient.dateNaissance) ? `${calculateAge(profil?.dateNaissance || (patient as any).dateNaissance)} ans` : "Âge non renseigné"}
              </span>
              <span className="flex items-center gap-2"><UserIcon className="w-4 h-4" /> {profil?.genre || "Genre non défini"}</span>
              <span className="flex items-center gap-2"><Phone className="w-4 h-4" /> {patient.telephone || "Pas de téléphone"}</span>
            </div>
            
            <div className="pt-4 flex flex-wrap justify-center sm:justify-start gap-3">
              <div className="px-4 py-2 bg-action-hover rounded-2xl border border-action-hover flex items-center gap-2">
                <Droplet className="w-4 h-4 text-on-action" />
                <span className="text-sm font-bold text-on-action">Groupe {BLOOD_GROUPS.find(g => g.value === profil?.groupeSanguin)?.label || "Inconnu"}</span>
              </div>
              <div className="px-4 py-2 bg-action-hover rounded-2xl border border-action-hover flex items-center gap-2">
                <Activity className="w-4 h-4 text-on-action" />
                <span className="text-sm font-bold text-on-action">
                  {(profil?.poids || patient.poids) || "-"} kg / {(profil?.taille || patient.taille) || "-"} cm
                </span>
              </div>
            </div>
          </div>
          
          <div className={`px-6 py-3 rounded-2xl border font-bold text-sm shadow-sm flex items-center gap-2 ${isMedecinTraitant ? "bg-attention-soft border-bordure text-attention-texte" : "bg-action-hover border-action-hover text-on-action"}`}>
            <ShieldAlert className="w-4 h-4" /> {isMedecinTraitant ? 'Médecin Traitant' : 'Structure Autorisée'}
          </div>
        </div>
      </div>

      {/* Actions Section for Doctor */}
      <div className="space-y-4">
        <h3 className="text-sm font-black text-texte-discret uppercase tracking-widest ml-1 flex items-center gap-2">
          <Plus className="w-4 h-4 text-texte-action" /> Actions Médicales
        </h3>
        <AddRecordForms patientId={patientId} onSuccess={fetchData} />
      </div>

      {/* Main Grid */}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Quick Stats */}
        <div className="space-y-6">
          <div className="bg-surface border border-bordure rounded-[2rem] p-6 shadow-sm">
            <h3 className="text-sm font-bold text-texte-discret uppercase tracking-widest mb-6">Aperçu Santé</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-action-soft rounded-3xl border border-bordure text-center space-y-1">
                <p className="text-2xl font-black text-texte-action">{stats?.consultations || 0}</p>
                <p className="text-[10px] font-bold text-texte-discret uppercase">Consultations</p>
              </div>
              <div className="p-4 bg-action-soft rounded-3xl border border-bordure text-center space-y-1">
                <p className="text-2xl font-black text-texte-action">{stats?.ordonnances || 0}</p>
                <p className="text-[10px] font-bold text-texte-discret uppercase">Ordonnances</p>
              </div>
              <div className="p-4 bg-action-soft rounded-3xl border border-bordure text-center space-y-1">
                <p className="text-2xl font-black text-texte-action">{stats?.vaccinations || 0}</p>
                <p className="text-[10px] font-bold text-texte-discret uppercase">Vaccins</p>
              </div>
              <div className="p-4 bg-danger-soft rounded-3xl border border-bordure text-center space-y-1">
                <p className="text-2xl font-black text-danger">{stats?.analyses || 0}</p>
                <p className="text-[10px] font-bold text-texte-discret uppercase">Analyses</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Details */}
        <div className="lg:col-span-2 space-y-6">
          {!profil ? (
            <div className="bg-surface border border-bordure rounded-[2rem] p-12 shadow-sm flex flex-col items-center justify-center text-center h-full min-h-[400px]">
              <div className="w-20 h-20 bg-surface-alt rounded-full flex items-center justify-center mb-6">
                <ShieldAlert className="w-10 h-10 text-texte-discret" />
              </div>
              <h3 className="text-xl font-bold text-texte mb-2">Profil Médical Masqué</h3>
              <p className="text-texte-discret max-w-md">
                Les informations médicales personnelles (allergies, pathologies, traitements) ne sont pas accessibles sans une autorisation explicite du patient ou un lien de médecin traitant.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Allergies Card */}
                <div className="bg-surface border border-bordure rounded-[2rem] p-8 shadow-sm relative overflow-hidden group">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-danger-soft flex items-center justify-center text-danger"><AlertCircle className="w-6 h-6" /></div>
                    <div>
                      <h3 className="font-bold text-texte ">Allergies</h3>
                      <p className="text-xs text-texte-discret">{allergies.length} signalée(s)</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {allergies.map((a, i) => (
                      <span key={i} className="px-3 py-1.5 bg-danger-soft border border-bordure text-danger rounded-xl text-xs font-bold">{a}</span>
                    ))}
                    {allergies.length === 0 && <p className="text-sm text-texte-discret italic">Aucune allergie déclarée.</p>}
                  </div>
                </div>

                {/* Pathologies Card */}
                <div className="bg-surface border border-bordure rounded-[2rem] p-8 shadow-sm relative overflow-hidden group">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-attention-soft flex items-center justify-center text-attention-texte"><Activity className="w-6 h-6" /></div>
                    <div>
                      <h3 className="font-bold text-texte ">Pathologies</h3>
                      <p className="text-xs text-texte-discret">{pathologies.length} maladie(s) chronique(s)</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {pathologies.map((p, i) => (
                      <span key={i} className="px-3 py-1.5 bg-attention-soft border border-bordure text-attention-texte rounded-xl text-xs font-bold">{p}</span>
                    ))}
                    {pathologies.length === 0 && <p className="text-sm text-texte-discret italic">Aucune pathologie déclarée.</p>}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Traitements Section */}
                <div className="bg-surface border border-bordure rounded-[2rem] p-8 shadow-sm">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-action-soft flex items-center justify-center text-texte-action"><ClipboardList className="w-6 h-6" /></div>
                    <h3 className="font-bold text-texte ">Traitements en cours</h3>
                  </div>
                  <div className="space-y-3">
                    {traitements.map((t, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 bg-surface-alt rounded-xl border border-bordure ">
                        <CheckCircle2 className="w-4 h-4 text-succes-texte" />
                        <span className="text-sm text-texte ">{t}</span>
                      </div>
                    ))}
                    {traitements.length === 0 && <p className="text-sm text-texte-discret italic">Aucun traitement en cours.</p>}
                  </div>
                </div>

                {/* Emergency Card */}
                <div className="bg-action rounded-[2rem] p-8 text-on-action shadow-sm relative overflow-hidden group">
                  <div className="relative z-10 space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-action-hover flex items-center justify-center"><Phone className="w-6 h-6" /></div>
                      <h3 className="font-bold">Contact d'urgence</h3>
                    </div>
                    <div>
                      <p className="text-on-action text-xs uppercase font-black tracking-widest mb-1">Personne à prévenir</p>
                      <p className="text-xl font-bold tracking-tight">{profil?.contactNom || "Non renseigné"}</p>
                      {profil?.contactTelephone && <p className="text-sm font-medium mt-1">{profil.contactTelephone}</p>}
                      {profil?.contactEmail && <p className="text-[10px] opacity-60">{profil.contactEmail}</p>}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      
      {/* History Section */}
      <div className="space-y-6">
        <h3 className="text-sm font-black text-texte-discret uppercase tracking-widest ml-1 flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-texte-action" /> Historique Médical
        </h3>

        {/* Recherche et filtre par type */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-texte-discret" />
            <input
              type="text"
              aria-label="Rechercher dans le carnet"
              placeholder="Rechercher dans le carnet (diagnostic, médicament, analyse, vaccin...)"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 bg-surface border border-bordure rounded-2xl text-texte focus:outline-none focus:ring-2 focus:ring-action/40 focus:border-action transition-all shadow-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par type">
            {filtresDisponibles.map((f) => (
              <button
                key={f.cle}
                type="button"
                aria-pressed={filtreType === f.cle}
                onClick={() => setFiltreType(f.cle)}
                className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
                  filtreType === f.cle
                    ? "bg-action border-action text-on-action"
                    : "bg-surface  border-bordure  text-texte-discret  hover:text-texte-action"
                }`}
              >
                {f.libelle} ({f.nombre})
              </button>
            ))}
          </div>
          <p className="text-sm text-texte-discret" aria-live="polite">
            {nombreResultats} élément(s) affiché(s)
          </p>
        </div>

        {aucunResultat && (
          <div className="text-center py-10 bg-surface border border-bordure rounded-[2rem] space-y-4">
            <p className="text-sm text-texte-discret">Aucun élément ne correspond à votre recherche.</p>
            <button
              type="button"
              onClick={effacerRecherche}
              className="px-5 py-2 bg-action text-on-action rounded-xl text-sm font-bold hover:bg-action-hover transition-colors"
            >
              Effacer la recherche
            </button>
          </div>
        )}

        {(voirConsultations || voirOrdonnances) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Consultations List */}
          {voirConsultations && (
          <div className="bg-surface border border-bordure rounded-[2rem] p-8 shadow-sm">
            <h4 className="font-bold text-texte mb-6 flex items-center gap-2">
              <Activity className="w-5 h-5 text-texte-action" /> Consultations
            </h4>
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin">
              {consultationsFiltrees.map((c) => (
                <div key={c.id} className="p-4 bg-surface-alt rounded-2xl border border-bordure hover:border-bordure transition-all group">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-bold text-texte-action">{new Date(c.dateConsultation).toLocaleDateString('fr-FR')}</span>
                    <span className="text-[10px] bg-surface-alt px-2 py-1 rounded-full text-texte-discret">{c.structure?.nom || "Externe"}</span>
                  </div>
                  <p className="text-sm font-bold text-texte mb-1">{c.motif}</p>
                  <p className="text-xs text-texte-discret line-clamp-2">{c.diagnostic || "Aucun diagnostic renseigné"}</p>
                  {c.medecinNom && <p className="text-[10px] text-texte-discret mt-2 italic">Par {c.medecinNom}</p>}
                </div>
              ))}
              {consultations.length === 0 && (
                <div className="text-center py-10 opacity-50">
                  <Activity className="w-10 h-10 mx-auto mb-2 text-texte-discret" />
                  <p className="text-sm">Aucune consultation enregistrée</p>
                </div>
              )}
            </div>
          </div>
          )}

          {/* Ordonnances List */}
          {voirOrdonnances && (
          <div className="bg-surface border border-bordure rounded-[2rem] p-8 shadow-sm">
            <h4 className="font-bold text-texte mb-6 flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-texte-action" /> Ordonnances
            </h4>
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin">
              {ordonnancesFiltrees.map((o) => (
                <div key={o.id} className="p-4 bg-surface-alt rounded-2xl border border-bordure hover:border-bordure transition-all">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-bold text-texte-action">{new Date(o.dateEmission).toLocaleDateString('fr-FR')}</span>
                    <CheckCircle2 className="w-4 h-4 text-succes-texte" />
                  </div>
                  <div className="space-y-1">
                    {Array.isArray(o.medicaments) ? o.medicaments.map((m: any, idx: number) => (
                      <p key={idx} className="text-xs text-texte flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-action" />
                        <strong>{m.nom}</strong> : {m.dosage}
                      </p>
                    )) : <p className="text-xs text-texte-discret italic">Format invalide</p>}
                  </div>
                </div>
              ))}
              {ordonnances.length === 0 && (
                <div className="text-center py-10 opacity-50">
                  <ClipboardList className="w-10 h-10 mx-auto mb-2 text-texte-discret" />
                  <p className="text-sm">Aucune ordonnance</p>
                </div>
              )}
            </div>
          </div>
          )}
        </div>
        )}

        {(voirVaccinations || voirAnalyses) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Vaccinations List */}
          {voirVaccinations && (
          <div className="bg-surface border border-bordure rounded-[2rem] p-8 shadow-sm">
            <h4 className="font-bold text-texte mb-6 flex items-center gap-2">
              <Droplet className="w-5 h-5 text-texte-action" /> Vaccinations
            </h4>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin">
              {vaccinationsFiltrees.map((v) => (
                <div key={v.id} className="flex items-center gap-4 p-3 bg-surface-alt rounded-xl border border-bordure ">
                  <div className="w-10 h-10 rounded-xl bg-action-soft flex items-center justify-center text-texte-action">
                    <Droplet className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-texte ">{v.vaccin}</p>
                    <p className="text-[10px] text-texte-discret">{new Date(v.dateVaccin).toLocaleDateString('fr-FR')}</p>
                  </div>
                  {v.prochainRappel && (
                    <div className="text-right">
                      <p className="text-[9px] font-black text-texte-discret uppercase">Prochain rappel</p>
                      <p className="text-[10px] font-bold text-attention-texte">{new Date(v.prochainRappel).toLocaleDateString('fr-FR')}</p>
                    </div>
                  )}
                </div>
              ))}
              {vaccinations.length === 0 && <p className="text-center py-6 text-sm text-texte-discret italic">Aucun vaccin</p>}
            </div>
          </div>
          )}

          {/* Lab Results (Analyses) */}
          {voirAnalyses && (
          <div className="bg-surface border border-bordure rounded-[2rem] p-8 shadow-sm">
            <h4 className="font-bold text-texte mb-6 flex items-center gap-2">
              <Activity className="w-5 h-5 text-danger" /> Résultats d'Analyses
            </h4>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin">
              {analysesFiltrees.map((a) => (
                <div key={a.id} className="p-4 bg-surface-alt rounded-xl border border-bordure ">
                  <div className="flex justify-between items-start mb-2">
                    <p className="text-sm font-bold text-texte ">{a.typeAnalyse}</p>
                    <span className="text-[10px] font-bold text-danger">{new Date(a.dateAnalyse).toLocaleDateString('fr-FR')}</span>
                  </div>
                  <p className="text-xs text-texte-discret line-clamp-1">{a.resultats}</p>
                  {a.laboratoire && <p className="text-[9px] text-texte-discret mt-2 uppercase tracking-wider font-bold">{a.laboratoire}</p>}
                </div>
              ))}
              {analyses.length === 0 && <p className="text-center py-6 text-sm text-texte-discret italic">Aucune analyse</p>}
            </div>
          </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}
