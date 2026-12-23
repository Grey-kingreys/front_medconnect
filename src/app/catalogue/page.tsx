"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react/no-unescaped-entities */

import { useState, useEffect, useCallback } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { 
  Search, 
  Pill, 
  Loader2, 
  Filter,
  Package,
  Info,
  ArrowRight,
  ShieldCheck,
  Stethoscope,
  Sparkles
} from "lucide-react";
import { getCatalogue, getCategories, Medicament } from "@/lib/api_pharmacie";
import Link from "next/link";

export default function PublicCataloguePage() {
  const [medicaments, setMedicaments] = useState<Medicament[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [medsRes, catsRes] = await Promise.all([
        getCatalogue(search, selectedCategory),
        getCategories()
      ]);
      setMedicaments(medsRes.data);
      setCategories(catsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 500);
    return () => clearTimeout(timer);
  }, [fetchData]);

  return (
    <div className="min-h-screen bg-surface-alt transition-colors duration-500">
      <Navbar />

      <main className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {/* Hero Section */}
        <div className="relative mb-16 text-center space-y-6 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-action-soft text-texte-action text-xs font-bold uppercase tracking-widest border border-bordure mb-4">
            <Sparkles className="w-4 h-4" />
            Base de données officielle
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-texte tracking-tight">
            Catalogue des <span className="text-texte-action">Médicaments</span>
          </h1>
          <p className="text-lg text-texte-discret max-w-2xl mx-auto leading-relaxed">
            Consultez la liste complète des médicaments autorisés, leurs dosages, 
            et vérifiez s'ils nécessitent une ordonnance.
          </p>
        </div>

        {/* Search & Filter Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-12">
          <div className="lg:col-span-3 relative group">
            <div className="relative flex items-center bg-surface border border-bordure rounded-[2rem] shadow-sm overflow-hidden ">
              <Search className="absolute left-6 w-6 h-6 text-texte-discret" />
              <input 
                type="text" 
                placeholder="Rechercher par nom, DCI ou catégorie..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-16 pr-6 py-6 bg-transparent text-texte text-lg focus:outline-none placeholder:text-texte-discret "
              />
              {loading && <Loader2 className="absolute right-6 w-6 h-6 text-texte-action animate-spin" />}
            </div>
          </div>

          <div className="relative group">
            <div className="relative flex items-center bg-surface border border-bordure rounded-[2rem] shadow-sm overflow-hidden h-full ">
              <Filter className="absolute left-6 w-5 h-5 text-texte-discret" />
              <select 
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full pl-14 pr-6 py-6 bg-transparent text-texte text-sm font-bold uppercase tracking-wider focus:outline-none appearance-none cursor-pointer"
              >
                <option value="">Toutes les catégories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {loading && medicaments.length === 0 ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 rounded-[2.5rem] bg-surface border border-bordure animate-pulse" />
            ))
          ) : medicaments.length === 0 ? (
            <div className="col-span-full py-32 text-center bg-surface rounded-[4rem] border border-dashed border-bordure">
              <div className="w-24 h-24 rounded-[2.5rem] bg-surface-alt flex items-center justify-center mx-auto text-texte-discret mb-6">
                <Package className="w-12 h-12" />
              </div>
              <h3 className="text-2xl font-bold text-texte ">Aucun médicament trouvé</h3>
              <p className="text-texte-discret mt-2">Réessayez avec d'autres mots-clés ou filtres.</p>
            </div>
          ) : (
            medicaments.map((med) => (
              <div 
                key={med.id} 
                className="group relative bg-surface border border-bordure rounded-[3rem] p-8 hover:border-bordure transition-all duration-500 flex flex-col overflow-hidden"
              >
                {/* Background Decoration */}
                
                <div className="flex-1 space-y-6 relative">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-2xl bg-action-soft flex items-center justify-center text-texte-action">
                      <Pill className="w-7 h-7" />
                    </div>
                    {med.ordonnanceRequise ? (
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-attention-soft text-attention-texte text-[10px] font-black rounded-full border border-attention/30 uppercase tracking-widest">
                        Ordonnance Requise
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-succes-soft text-succes-texte text-[10px] font-black rounded-full border border-succes/30 uppercase tracking-widest">
                        Vente Libre
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-2xl font-black text-texte leading-tight group-hover:text-texte-action transition-colors">
                      {med.nom}
                    </h3>
                    <p className="text-sm font-bold text-texte-discret uppercase tracking-widest mt-1 opacity-60">
                      {med.nomGenerique || "Dénomination Commune"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1 bg-surface-alt text-texte-discret text-[10px] font-black rounded-lg uppercase tracking-wider border border-bordure">
                      {med.categorie}
                    </span>
                    {med.formes.map(forme => (
                      <span key={forme} className="px-3 py-1 bg-action-soft text-texte-action text-[10px] font-black rounded-lg uppercase tracking-wider border border-bordure">
                        {forme}
                      </span>
                    ))}
                  </div>

                  <p className="text-sm text-texte-discret line-clamp-3 leading-relaxed">
                    {med.description || "Aucune description détaillée disponible pour ce médicament dans notre base de données."}
                  </p>
                </div>

                <div className="mt-8 pt-6 border-t border-bordure flex flex-col gap-3">
                  <Link 
                    href={`/dashboard/medicaments?q=${encodeURIComponent(med.nom)}`}
                    className="w-full py-4 bg-action text-on-action rounded-2xl text-xs font-bold hover:bg-action-hover transition-colors flex items-center justify-center gap-2 group/btn"
                  >
                    Trouver en pharmacie
                    <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Info Section */}
        <div className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-12 border-t border-bordure pt-20">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-succes-soft flex items-center justify-center text-succes-texte">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h4 className="text-xl font-bold text-texte ">Fiabilité Totale</h4>
            <p className="text-texte-discret text-sm leading-relaxed">
              Les données de notre catalogue sont mises à jour quotidiennement en collaboration avec les autorités sanitaires.
            </p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-action-soft flex items-center justify-center text-texte-action">
              <Stethoscope className="w-6 h-6" />
            </div>
            <h4 className="text-xl font-bold text-texte ">Conseil Médical</h4>
            <p className="text-texte-discret text-sm leading-relaxed">
              Ne pratiquez jamais l'automédication. Consultez toujours un professionnel de santé avant de prendre un traitement.
            </p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-action-soft flex items-center justify-center text-texte-action">
              <Info className="w-6 h-6" />
            </div>
            <h4 className="text-xl font-bold text-texte ">Accessibilité</h4>
            <p className="text-texte-discret text-sm leading-relaxed">
              Trouvez instantanément la pharmacie la plus proche disposant de votre médicament au meilleur prix.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
