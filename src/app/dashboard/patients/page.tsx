"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/immutability */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect } from "react";
import { 
  Users, 
  Search, 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  FileText, 
  ChevronRight, 
  Loader2, 
  AlertCircle,
  Plus,
  Activity,
  Ruler,
  Scale,
  Filter
} from "lucide-react";
import { getMyPatients, PatientSummary } from "@/lib/api_patients";
import Link from "next/link";
import DoctorAddRecordModal from "@/components/DoctorAddRecordModal";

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

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const res = await getMyPatients();
      setPatients(res.data);
    } catch (err) {
      setError("Impossible de charger la liste des patients.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter(p => 
    p.nom.toLowerCase().includes(search.toLowerCase()) ||
    p.prenom.toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase()) ||
    p.telephone.includes(search)
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-texte ">
            Mes Patients
          </h1>
          <p className="text-texte-discret mt-1">
            Gérez la liste des patients ayant consulté dans votre établissement
          </p>
        </div>
        
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-action hover:bg-action-hover text-on-action rounded-xl font-semibold transition-all shadow-sm active:scale-95"
        >
          <Plus className="w-5 h-5" />
          Nouvelle Consultation
        </button>
      </div>

      <DoctorAddRecordModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        type="consultation" 
        onSuccess={fetchPatients} 
      />

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-texte-discret" />
          <input 
            type="text"
            placeholder="Rechercher un patient par nom, email ou téléphone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 bg-surface border border-bordure rounded-2xl text-texte focus:outline-none focus:ring-2 focus:ring-action/40 focus:border-action transition-all shadow-sm"
          />
        </div>
        <button className="flex items-center gap-2 px-5 py-3.5 bg-surface border border-bordure rounded-2xl text-texte-discret hover:text-texte-action transition-all shadow-sm">
          <Filter className="w-5 h-5" />
          <span>Filtres</span>
        </button>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <LoadingSpinner />
          <p className="text-texte-discret animate-pulse">Chargement de votre patientèle...</p>
        </div>
      ) : error ? (
        <div className="p-8 bg-danger-soft border border-bordure rounded-3xl text-center">
          <AlertCircle className="w-12 h-12 text-danger mx-auto mb-4" />
          <h3 className="text-lg font-bold text-danger mb-2">Une erreur est survenue</h3>
          <p className="text-danger">{error}</p>
          <button onClick={fetchPatients} className="mt-4 px-6 py-2 bg-danger-fond text-on-action rounded-xl hover:bg-danger-fond-hover transition-colors">
            Réessayer
          </button>
        </div>
      ) : filteredPatients.length === 0 ? (
        <div className="p-16 bg-surface border border-bordure rounded-3xl text-center">
          <div className="w-20 h-20 bg-surface-alt rounded-full flex items-center justify-center mx-auto mb-6">
            <Users className="w-10 h-10 text-texte-discret" />
          </div>
          <h3 className="text-xl font-bold text-texte mb-2">Aucun patient trouvé</h3>
          <p className="text-texte-discret max-w-md mx-auto">
            {search ? "Aucun résultat ne correspond à votre recherche." : "Vous n'avez pas encore de patients enregistrés dans cette structure."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPatients.map((patient) => (
            <div 
              key={patient.id}
              className="group relative bg-surface border border-bordure rounded-3xl p-6 hover:border-bordure hover:shadow-sm transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-14 h-14 bg-action-soft rounded-2xl flex items-center justify-center border border-bordure group-hover:scale-110 transition-transform duration-300">
                  <User className="w-7 h-7 text-texte-action" />
                </div>
                {patient.profilMedical?.groupeSanguin && (
                  <span className="px-3 py-1 bg-danger-soft text-danger text-[10px] font-bold rounded-full border border-bordure uppercase">
                    GS: {patient.profilMedical.groupeSanguin.replace('_POSITIF', '+').replace('_NEGATIF', '-')}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <h3 className="text-lg font-bold text-texte truncate">
                  {patient.prenom} {patient.nom}
                </h3>
                <div className="flex items-center gap-2 text-sm text-texte-discret">
                  <Mail className="w-3.5 h-3.5" />
                  <span className="truncate">{patient.email}</span>
                </div>
                {patient.telephone && (
                  <div className="flex items-center gap-2 text-sm text-texte-discret">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{patient.telephone}</span>
                  </div>
                )}
                {patient.dateNaissance && (
                  <div className="flex items-center gap-2 text-sm text-texte-discret">
                    <Activity className="w-3.5 h-3.5" />
                    <span>{calculateAge(patient.dateNaissance)} ans</span>
                  </div>
                )}
                {patient.taille && (
                  <div className="flex items-center gap-2 text-sm text-texte-discret">
                    <Ruler className="w-3.5 h-3.5" />
                    <span>{patient.taille} cm</span>
                  </div>
                )}
                {patient.poids && (
                  <div className="flex items-center gap-2 text-sm text-texte-discret">
                    <Scale className="w-3.5 h-3.5" />
                    <span>{patient.poids} kg</span>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-6 border-t border-bordure space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-texte-discret flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Dernière visite
                  </span>
                  <span className="font-medium text-texte ">
                    {new Date(patient.derniereConsultation).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-start gap-2 p-3 bg-surface-alt rounded-xl">
                  <FileText className="w-4 h-4 text-texte-action mt-0.5" />
                  <div>
                    <p className="text-[10px] font-bold text-texte-discret uppercase tracking-wider">Dernier Motif</p>
                    <p className="text-xs text-texte-discret line-clamp-1">{patient.dernierMotif}</p>
                  </div>
                </div>
              </div>

              <Link 
                href={`/dashboard/carnet/${patient.id}`}
                className="mt-4 w-full flex items-center justify-center gap-2 py-3 bg-action text-on-action rounded-2xl text-sm font-bold opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300 shadow-sm"
              >
                Voir le carnet
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
