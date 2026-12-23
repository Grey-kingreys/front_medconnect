"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/set-state-in-effect */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { 
  Pill, 
  Search, 
  MapPin, 
  Phone, 
  Clock, 
  ChevronRight, 
  Filter, 
  Building2, 
  Map as MapIcon, 
  LayoutGrid,
  Loader2,
  CheckCircle2,
  XCircle,
  Package,
  ExternalLink
} from "lucide-react";
import { useRouter } from "next/navigation";
import { getAllStructures, MyStructure } from "@/lib/api_structure";
import GlobePicker from "@/components/GlobePicker";

export default function PharmaciesPage() {
  const router = useRouter();
  const [pharmacies, setPharmacies] = useState<MyStructure[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [selectedPharmacy, setSelectedPharmacy] = useState<MyStructure | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllStructures();
      // Filter only configured and active pharmacies
      setPharmacies(res.data.filter(s => s.type === "PHARMACIE"));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = pharmacies.filter(p => 
    p.nom.toLowerCase().includes(search.toLowerCase()) ||
    (p.ville || "").toLowerCase().includes(search.toLowerCase()) ||
    (p.adresse || "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <LoadingSpinner />
        <p className="text-texte-discret animate-pulse">Recherche des pharmacies...</p>
      </div>
    );
  }

  const isOpenNow = (s: MyStructure) => {
    // 1. Si la structure est de garde, elle est forcément ouverte
    if (s.estDeGarde) return true;

    // 2. Si le gérant a forcé le statut manuellement
    if (s.estOuvertManuel === true) return true;
    if (s.estOuvertManuel === false) return false;

    // 3. Sinon, on suit les horaires automatiques
    if (!s.horaires) return true;

    try {
      const schedule = JSON.parse(s.horaires);
      const days = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
      const today = days[new Date().getDay()];
      const timeRange = schedule[today];

      if (!timeRange || timeRange === "Fermé") return false;

      const [open, close] = timeRange.split('-');
      if (!open || !close) return false;

      const now = new Date();
      const currentMins = now.getHours() * 60 + now.getMinutes();
      const [openH, openM] = open.split(':').map(Number);
      const [closeH, closeM] = close.split(':').map(Number);
      const openMins = openH * 60 + (openM || 0);
      const closeMins = closeH * 60 + (closeM || 0);

      return currentMins >= openMins && currentMins <= closeMins;
    } catch {
      return true;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-texte tracking-tight">
            Pharmacies Proches
          </h1>
          <p className="text-texte-discret text-sm mt-1">Trouvez les pharmacies de garde et vérifiez la disponibilité des médicaments.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-surface border border-bordure rounded-2xl p-1 shadow-sm">
            <button 
              onClick={() => setViewMode("list")}
              className={`p-2 rounded-xl transition-all ${viewMode === "list" ? "bg-action text-on-action shadow-sm" : "text-texte-discret hover:text-succes-texte"}`}
            >
              <LayoutGrid className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setViewMode("map")}
              className={`p-2 rounded-xl transition-all ${viewMode === "map" ? "bg-action text-on-action shadow-sm" : "text-texte-discret hover:text-succes-texte"}`}
            >
              <MapIcon className="w-5 h-5" />
            </button>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
            <input 
              type="text" 
              placeholder="Ville, nom..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-surface border border-bordure rounded-2xl text-sm focus:outline-none focus:border-succes transition-all shadow-sm"
            />
          </div>
        </div>
      </div>

      {viewMode === "map" ? (
        <div className="relative h-[600px] rounded-[3rem] overflow-hidden border border-bordure shadow-sm">
          <GlobePicker 
            structures={filtered.map(p => ({
              id: p.id,
              lat: p.latitude || 0,
              lng: p.longitude || 0,
              label: p.nom,
              type: p.type
            }))}
            onStructureClick={(id) => {
              const p = pharmacies.find(x => x.id === id);
              if (p) setSelectedPharmacy(p);
            }}
            className="w-full h-full"
          />
          
          {/* Overlay info if selected from map */}
          {selectedPharmacy && (
            <div className="absolute bottom-8 left-8 right-8 sm:left-auto sm:right-8 sm:w-96 animate-slide-up">
              <div className="bg-surface rounded-3xl p-6 shadow-sm border border-bordure">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-succes-soft rounded-2xl text-succes-texte"><Pill className="w-6 h-6" /></div>
                  <button onClick={() => setSelectedPharmacy(null)} className="p-2 hover:bg-surface-alt rounded-full"><XCircle className="w-5 h-5 text-texte-discret" /></button>
                </div>
                <h3 className="text-xl font-bold text-texte mb-2">{selectedPharmacy.nom}</h3>
                <p className="text-sm text-texte-discret mb-4 flex items-center gap-2"><MapPin className="w-4 h-4" /> {selectedPharmacy.adresse}, {selectedPharmacy.ville}</p>
                
                <div className="flex items-center gap-2 text-xs font-bold mb-6">
                  <span className={`px-2 py-0.5 rounded-full uppercase tracking-widest ${isOpenNow(selectedPharmacy) ? 'bg-succes-soft text-succes-texte' : 'bg-danger-soft text-danger'}`}>
                    {isOpenNow(selectedPharmacy) ? 'Ouvert' : 'Fermé'}
                  </span>
                  {selectedPharmacy.estDeGarde && (
                    <span className="px-2 py-0.5 rounded-full bg-attention-soft text-attention-texte uppercase tracking-widest">De Garde</span>
                  )}
                </div>

                <button 
                  onClick={() => router.push(`/dashboard/medicaments?pharmacieId=${selectedPharmacy.id}`)}
                  className="w-full py-4 bg-action text-on-action rounded-2xl font-bold shadow-sm hover:bg-action-hover transition-all flex items-center justify-center gap-2"
                >
                  Consulter le stock <Package className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.length === 0 ? (
            <div className="col-span-full py-20 text-center bg-surface rounded-[3rem] border border-dashed border-bordure">
               <Pill className="w-12 h-12 text-texte-discret mx-auto mb-4" />
               <p className="text-texte-discret font-medium">Aucune pharmacie trouvée dans cette zone.</p>
            </div>
          ) : (
            filtered.map((p) => (
              <div key={p.id} className="group bg-surface border border-bordure rounded-[2.5rem] p-8 hover:border-succes/30 hover:shadow-sm transition-all duration-300 relative overflow-hidden">
                {p.estDeGarde && (
                  <div className="absolute top-0 right-0 px-6 py-2 bg-action text-on-action text-[10px] font-black uppercase tracking-widest rounded-bl-3xl shadow-sm">
                    De Garde
                  </div>
                )}
                
                <div className="space-y-6">
                  <div className="w-16 h-16 rounded-2xl bg-succes-soft flex items-center justify-center text-succes-texte group-hover:scale-110 transition-transform">
                    <Building2 className="w-8 h-8" />
                  </div>
                  
                  <div>
                    <h3 className="text-xl font-bold text-texte mb-2">{p.nom}</h3>
                    <div className="space-y-2">
                      <p className="text-sm text-texte-discret flex items-start gap-2"><MapPin className="w-4 h-4 shrink-0 mt-0.5 text-texte-discret" /> {p.adresse} · {p.ville}</p>
                      <p className="text-sm text-texte-discret flex items-center gap-2"><Phone className="w-4 h-4 text-texte-discret" /> {p.telephone || "Non renseigné"}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-bordure flex items-center justify-between">
                    <div className={`flex items-center gap-2 text-xs font-bold ${isOpenNow(p) ? 'text-succes-texte' : 'text-danger'}`}>
                      <Clock className="w-4 h-4" />
                      <span>{isOpenNow(p) ? 'Ouvert' : 'Fermé'}</span>
                    </div>
                    <button className="p-3 bg-surface-alt rounded-2xl text-texte-discret group-hover:text-succes-texte group-hover:bg-succes-soft transition-all">
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <button 
                    onClick={() => router.push(`/dashboard/medicaments?pharmacieId=${p.id}`)}
                    className="w-full py-4 bg-succes-soft hover:bg-action text-succes-texte hover:text-on-action rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2"
                  >
                    Voir les stocks <Package className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
