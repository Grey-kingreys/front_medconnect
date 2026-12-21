"use client";
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  Search, 
  Pill, 
  MapPin, 
  Phone,
  Loader2,
  Navigation,
  Navigation2,
  Map as MapIcon,
  LayoutGrid,
  Info,
  DollarSign,
  LocateFixed,
  XCircle,
  AlertTriangle
} from "lucide-react";
import { StockMedicament, rechercherMedicaments } from "@/lib/api_pharmacie";
import GlobePicker from "@/components/GlobePicker";
import { localiserPrecisement, REGLAGES_RAPIDES } from "@/lib/geolocalisation";

function MedicamentsContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pharmacieId = searchParams.get("pharmacieId");

  // Rediriger le pharmacien vers son propre stock s'il tente d'accéder à la recherche globale
  useEffect(() => {
    if (user?.role === "PHARMACIEN") {
      router.replace("/dashboard/stock");
    }
  }, [user, router]);

  const [results, setResults] = useState<StockMedicament[]>([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [selectedStock, setSelectedStock] = useState<StockMedicament | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  
  const [sortBy, setSortBy] = useState<"distance" | "price">("distance");

  // Get user location on mount
  useEffect(() => {
    let actif = true;
    localiserPrecisement(REGLAGES_RAPIDES).then((r) => {
      if (!actif) return;
      if (r.ok) {
        setUserLocation({ lat: r.position.latitude, lng: r.position.longitude });
        setLocationError(null);
        return;
      }
      setLocationError(
        r.cause === "refusee"
          ? "Accès à la position refusé. Tri par prix activé par défaut."
          : r.cause === "non_prise_en_charge"
            ? "Géolocalisation non supportée par votre navigateur."
            : "Position introuvable pour le moment. Tri par prix activé par défaut."
      );
      setSortBy("price");
    });
    return () => { actif = false; };
  }, []);

  const handleSearch = useCallback(async (searchQuery: string, pId?: string | null) => {
    setLoading(true);
    try {
      const res = await rechercherMedicaments(
        searchQuery || undefined, 
        userLocation?.lat, 
        userLocation?.lng,
        undefined,
        pId || undefined
      );
      setResults(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [userLocation]);

  // Initial load or search query change
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      // Load if we have a search query OR if it's the initial load (empty query but we want to show something)
      handleSearch(q, pharmacieId);
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [q, pharmacieId, handleSearch]);

  const sortedResults = [...results].sort((a, b) => {
    if (sortBy === "distance") {
      if (a.distanceKm === null || a.distanceKm === undefined) return 1;
      if (b.distanceKm === null || b.distanceKm === undefined) return -1;
      return a.distanceKm - b.distanceKm;
    } else {
      return (a.prixUnitaire || 0) - (b.prixUnitaire || 0);
    }
  });

  const handleSelectOnMap = (stock: StockMedicament) => {
    setSelectedStock(stock);
    setViewMode("map");
  };

  const handleRoute = (stock: StockMedicament) => {
    if (!stock.structure?.latitude || !stock.structure?.longitude) return;
    const origin = userLocation ? `&origin=${userLocation.lat},${userLocation.lng}` : "";
    const url = `https://www.google.com/maps/dir/?api=1&destination=${stock.structure.latitude},${stock.structure.longitude}${origin}`;
    window.open(url, '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-20">
      {/* Header & Search */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black text-texte tracking-tight" style={{ fontFamily: "var(--font-outfit)" }}>
              Trouver un médicament
            </h1>
            <p className="text-texte-discret text-sm mt-1">Recherchez la disponibilité et comparez les prix à proximité.</p>
          </div>
          
          <div className="flex items-center bg-surface border border-bordure rounded-2xl p-1 shadow-sm shrink-0">
             <button 
              onClick={() => setViewMode("list")} 
              className={`p-2 rounded-xl transition-all ${viewMode === "list" ? "bg-action text-on-action shadow-sm" : "text-texte-discret hover:text-texte-action"}`}
             >
              <LayoutGrid className="w-5 h-5" />
             </button>
             <button 
              onClick={() => setViewMode("map")} 
              className={`p-2 rounded-xl transition-all ${viewMode === "map" ? "bg-action text-on-action shadow-sm" : "text-texte-discret hover:text-texte-action"}`}
             >
              <MapIcon className="w-5 h-5" />
             </button>
          </div>
        </div>

        {locationError && (
          <div className="p-4 bg-attention-soft border border-attention rounded-2xl flex items-center gap-3 text-attention-texte text-xs font-bold animate-fade-in">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <p>{locationError}</p>
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1 group">
            <div className="absolute -inset-1 bg-action-soft rounded-2xl opacity-20 group-focus-within:opacity-40 transition-all" />
            <div className="relative flex items-center bg-surface border border-bordure rounded-2xl shadow-sm">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-texte-discret" />
              <input 
                type="text" 
                placeholder="Nom du médicament (ex: Coartem, Paracétamol...)" 
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="w-full pl-14 pr-4 py-4 bg-transparent rounded-2xl text-base focus:outline-none focus:ring-0 transition-all"
              />
              {loading && <Loader2 className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-texte-action animate-spin" />}
            </div>
          </div>
          
          <div className="flex items-center bg-surface border border-bordure rounded-2xl p-1.5 shadow-sm shrink-0">
            <button 
              onClick={() => setSortBy("distance")}
              disabled={!!locationError}
              className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all ${sortBy === "distance" ? "bg-action text-on-action shadow-sm" : "text-texte-discret hover:bg-surface-alt disabled:opacity-30 disabled:cursor-not-allowed"}`}
            >
              <LocateFixed className="w-4 h-4" /> Distance
            </button>
            <button 
              onClick={() => setSortBy("price")}
              className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all ${sortBy === "price" ? "bg-action text-on-action shadow-sm" : "text-texte-discret hover:bg-surface-alt"}`}
            >
              <DollarSign className="w-4 h-4" /> Prix
            </button>
          </div>
        </div>
      </div>

      {viewMode === "map" ? (
        <div className="relative h-[650px] rounded-[3rem] overflow-hidden border border-bordure shadow-sm">
          <GlobePicker 
            structures={sortedResults.map(r => ({
              id: r.id,
              lat: r.structure?.latitude || 0,
              lng: r.structure?.longitude || 0,
              label: r.structure?.nom || "",
              type: "PHARMACIE"
            }))}
            initialLat={selectedStock?.structure?.latitude}
            initialLng={selectedStock?.structure?.longitude}
            onStructureClick={(id) => {
              const s = results.find(x => x.id === id);
              if (s) setSelectedStock(s);
            }}
            className="w-full h-full"
          />
          
          {selectedStock && (
            <div className="absolute bottom-8 left-8 right-8 sm:left-auto sm:right-8 sm:w-96 animate-slide-up">
              <div className="bg-surface rounded-[2.5rem] p-6 shadow-sm border border-bordure overflow-hidden relative group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-action-soft rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                
                <div className="relative space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="p-3 bg-action-soft rounded-2xl text-texte-action"><Pill className="w-6 h-6" /></div>
                    <button onClick={() => setSelectedStock(null)} className="p-2 hover:bg-surface-alt rounded-full text-texte-discret transition-colors">
                      <XCircle className="w-6 h-6" />
                    </button>
                  </div>
                  
                  <div>
                    <h3 className="text-xl font-black text-texte leading-tight">{selectedStock.medicament.nom}</h3>
                    <p className="text-sm font-bold text-texte-action mt-1">{selectedStock.structure?.nom}</p>
                    <p className="text-xs text-texte-discret flex items-center gap-2 mt-2"><MapPin className="w-4 h-4" /> {selectedStock.structure?.adresse}, {selectedStock.structure?.ville}</p>
                  </div>

                  <div className="flex items-center justify-between py-4 border-y border-bordure">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-texte-discret mb-1">Prix</p>
                      <p className="text-lg font-black text-texte">GNF {selectedStock.prixUnitaire?.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest text-texte-discret mb-1">Distance</p>
                      <p className="text-lg font-black text-texte">{selectedStock.distanceKm?.toFixed(1) || "-"} km</p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button 
                      onClick={() => handleRoute(selectedStock)}
                      className="flex-1 py-4 bg-action text-on-action rounded-2xl font-bold shadow-sm hover:bg-action-hover transition-all flex items-center justify-center gap-2"
                    >
                      <Navigation2 className="w-4 h-4" /> Itinéraire
                    </button>
                    <button className="p-4 bg-surface-alt text-texte-discret rounded-2xl hover:text-texte-action transition-all">
                      <Phone className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {sortedResults.length === 0 && !loading ? (
            <div className="col-span-full py-32 text-center space-y-6 bg-surface rounded-[4rem] border border-dashed border-bordure">
              <div className="w-24 h-24 rounded-[2.5rem] bg-action-soft flex items-center justify-center mx-auto text-texte-action">
                <Info className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-texte">Aucun médicament disponible</h3>
                <p className="text-texte-discret text-sm mt-2">Réessayez avec un autre nom ou changez vos filtres.</p>
              </div>
            </div>
          ) : (
            sortedResults.map((s) => (
              <div key={s.id} className="group bg-surface border border-bordure rounded-[3rem] p-8 hover:border-action transition-all duration-500 relative overflow-hidden flex flex-col">
                <div className="absolute top-0 right-0 w-32 h-32 bg-action-soft rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                
                <div className="flex-1 space-y-6">
                  <div className="flex items-start justify-between">
                    <div className="w-16 h-16 rounded-[1.5rem] bg-action-soft flex items-center justify-center text-texte-action group-hover:scale-110 transition-transform">
                      <Pill className="w-8 h-8" />
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest text-texte-discret mb-1">Prix Unitaire</p>
                      <p className="text-xl font-black text-texte group-hover:text-texte-action transition-colors">
                        GNF {s.prixUnitaire?.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-2xl font-black text-texte leading-tight">{s.medicament.nom}</h3>
                    <p className="text-xs font-bold text-texte-discret uppercase tracking-widest mt-1 opacity-60">{s.medicament.nomGenerique || "Catégorie: " + s.medicament.categorie}</p>
                  </div>

                  <div className="p-4 bg-surface-alt rounded-2xl space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center border border-bordure">
                        <MapPin className="w-4 h-4 text-texte-action" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] font-bold text-texte-discret uppercase">Structure</p>
                        <p className="text-xs font-bold text-texte truncate">{s.structure?.nom}</p>
                      </div>
                      <div className="text-right">
                         <span className="text-[10px] font-black text-texte-action bg-action-soft px-2 py-1 rounded-md">
                           {s.distanceKm?.toFixed(1) || "-"} km
                         </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-bordure flex gap-3">
                  <button 
                    onClick={() => handleSelectOnMap(s)}
                    className="flex-1 py-4 bg-neutre-soft text-texte rounded-2xl text-xs font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2"
                  >
                    <MapIcon className="w-4 h-4" /> Voir Carte
                  </button>
                  <button 
                    onClick={() => handleRoute(s)}
                    className="flex-1 py-4 bg-action text-on-action rounded-2xl text-xs font-bold shadow-sm hover:bg-action-hover transition-all flex items-center justify-center gap-2"
                  >
                    <Navigation className="w-4 h-4" /> Itinéraire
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

export default function MedicamentsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner />
      </div>
    }>
      <MedicamentsContent />
    </Suspense>
  );
}
