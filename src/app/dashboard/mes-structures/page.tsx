"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/set-state-in-effect, @typescript-eslint/no-explicit-any, react/no-unescaped-entities */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast, messageErreurPour } from "@/hooks/useToast";
import { Building2, Plus, ShieldAlert, XCircle, Search, MapPin, CheckCircle2, Loader2, QrCode } from "lucide-react";
import { ShareDossierModal } from "@/components/modals/ShareDossierModal";
import { 
  getAllStructures, 
  getMesAutorisations, 
  autoriserStructure, 
  revoquerStructure, 
  MyStructure, 
  Autorisation,
  ApiError
} from "@/lib/api_structure";

export default function MesStructuresPage() {
  const { user } = useAuth();
  const { notifier } = useToast();
  const [autorisations, setAutorisations] = useState<Autorisation[]>([]);
  const [toutesStructures, setToutesStructures] = useState<MyStructure[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showShare, setShowShare] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [authRes, structsRes] = await Promise.all([
        getMesAutorisations(),
        getAllStructures()
      ]);
      setAutorisations(authRes.data.autorisationsStructures || []);
      setToutesStructures(structsRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "PATIENT") {
      fetchData();
    }
  }, [user, fetchData]);

  const handleAutoriser = async (structureId: string) => {
    setActionLoading(structureId);
    try {
      await autoriserStructure(structureId);
      await fetchData();
    } catch (err: any) {
      notifier(messageErreurPour(err, "L'établissement n'a pas pu être autorisé à voir votre carnet. Vérifiez votre connexion puis réessayez."), "erreur");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRevoquer = async (structureId: string) => {
    if (!confirm("Voulez-vous vraiment révoquer l'accès à cette structure ?")) return;
    setActionLoading(structureId);
    try {
      await revoquerStructure(structureId);
      await fetchData();
    } catch (err: any) {
      notifier(messageErreurPour(err, "L'accès de l'établissement n'a pas pu être retiré. Vérifiez votre connexion puis réessayez."), "erreur");
    } finally {
      setActionLoading(null);
    }
  };

  if (user?.role !== "PATIENT") {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <ShieldAlert className="w-16 h-16 text-danger" />
        <p className="text-xl font-bold text-texte">Accès refusé</p>
        <p className="text-texte-discret">Seuls les patients peuvent gérer leurs autorisations de structures.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  const autorisedStructureIds = new Set(autorisations.map(a => a.structureId));
  
  const filteredStructures = toutesStructures.filter(s => 
    !autorisedStructureIds.has(s.id) && 
    (s.nom.toLowerCase().includes(search.toLowerCase()) || 
     s.ville?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-texte">
            Mes Structures Autorisées
          </h1>
          <p className="text-texte-discret mt-2">
            Gérez les hôpitaux et cliniques qui ont le droit de consulter votre dossier médical.
          </p>
        </div>
        <button
          onClick={() => setShowShare(true)}
          className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-on-action bg-action hover:bg-action-hover shrink-0"
        >
          <QrCode className="w-4 h-4" /> Partager mon dossier
        </button>
      </div>

      {showShare && <ShareDossierModal onClose={() => setShowShare(false)} />}

      {/* Structures Autorisées */}
      <div className="bg-surface border border-bordure rounded-3xl p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-succes-soft flex items-center justify-center text-succes-texte">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-bold text-texte">Accès accordés ({autorisations.length})</h2>
        </div>

        {autorisations.length === 0 ? (
          <div className="text-center py-10 bg-surface-alt rounded-2xl border border-dashed border-bordure">
            <ShieldAlert className="w-10 h-10 text-texte-discret mx-auto mb-3" />
            <p className="text-texte-discret font-medium">Vous n'avez autorisé aucune structure.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {autorisations.map(auth => (
              <div key={auth.id} className="p-5 bg-surface-alt border border-bordure rounded-2xl flex flex-col justify-between group">
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="p-2 bg-surface rounded-lg shadow-sm">
                      <Building2 className="w-5 h-5 text-succes-texte" />
                    </div>
                    <span className="text-xs font-bold px-2 py-1 bg-succes-soft text-succes-texte rounded-md">
                      Autorisé
                    </span>
                  </div>
                  <h3 className="font-bold text-texte mb-1 line-clamp-1">{auth.structure.nom}</h3>
                  <p className="text-xs text-texte-discret flex items-center gap-1 mb-4">
                    Type : {auth.structure.type}
                  </p>
                </div>
                
                <button 
                  onClick={() => handleRevoquer(auth.structureId)}
                  disabled={actionLoading === auth.structureId}
                  className="w-full py-2 bg-surface border border-bordure hover:bg-danger-fond-hover hover:border-danger hover:text-danger text-texte-discret rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2"
                >
                  {actionLoading === auth.structureId ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                  Révoquer l'accès
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ajouter une structure */}
      <div className="bg-surface border border-bordure rounded-3xl p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-action-soft flex items-center justify-center text-texte-action">
              <Plus className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-texte">Autoriser une nouvelle structure</h2>
          </div>
          
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
            <input 
              type="text" 
              placeholder="Rechercher (nom, ville)..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-surface-alt border border-bordure rounded-xl text-sm focus:outline-none focus:border-action transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStructures.length === 0 ? (
            <div className="col-span-full text-center py-10">
              <p className="text-texte-discret font-medium">Aucune structure trouvée.</p>
            </div>
          ) : (
            filteredStructures.slice(0, 9).map(struct => (
              <div key={struct.id} className="p-5 bg-surface-alt border border-bordure rounded-2xl flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-texte mb-1 line-clamp-1">{struct.nom}</h3>
                  <div className="flex items-center gap-2 text-xs text-texte-discret mb-4">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {struct.ville || "Ville inconnue"}</span>
                    <span>•</span>
                    <span>{struct.type}</span>
                  </div>
                </div>
                
                <button 
                  onClick={() => handleAutoriser(struct.id)}
                  disabled={actionLoading === struct.id}
                  className="w-full py-2 bg-action hover:bg-action-hover text-on-action rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2"
                >
                  {actionLoading === struct.id ? <Loader2 className="w-4 h-4 animate-spin" /> : "Autoriser l'accès"}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
