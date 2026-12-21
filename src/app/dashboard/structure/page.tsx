"use client";
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import {
  Building2, Users, MapPin, Phone, Mail, Edit3,
  AlertCircle, Stethoscope, Pill, Activity,
} from "lucide-react";
import { DonutChart } from "@/components/charts/DonutChart";
import { StatCard } from "@/components/charts/StatCard";
import { getMyStructure, setMyLogo, removeMyLogo, MyStructure, ApiError } from "@/lib/api_structure";
import { StructureModal } from "@/components/modals/StructureModal";
import FileUpload from "@/components/FileUpload";
import ImageWithFallback from "@/components/ImageWithFallback";
import type { StoredFileView } from "@/lib/api_storage";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";
import { lireContexteAcces } from "@/lib/acces";
import { estRouteAutorisee } from "@/lib/navigation_tableau_de_bord";
import { MaPharmacie } from "./MaPharmacie";

const TYPE_LABEL: Record<string, string> = { HOPITAL: "Hôpital", CLINIQUE: "Clinique", PHARMACIE: "Pharmacie" };



export default function MyStructurePage() {
  const { user, profile } = useAuth();
  const contexte = user ? lireContexteAcces(user, profile ?? null) : null;
  // Droits de la vue pharmacie (en mode de repli, on suit le rôle de l'administrateur)
  const peutModifier = contexte?.mode === "permissions" ? contexte.permissions.has("structure:write") : user?.role === "STRUCTURE_ADMIN";
  const peutGererEquipe = contexte?.mode === "permissions" ? contexte.permissions.has("membre:manage") : user?.role === "STRUCTURE_ADMIN";
  const peutVoirEquipe = contexte !== null && estRouteAutorisee("/dashboard/membres", contexte);
  const [structure, setStructure] = useState<MyStructure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showEdit, setShowEdit] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [logoError, setLogoError] = useState("");

  const fetch = useCallback(async () => {
    setLoading(true); setError("");
    try { setStructure((await getMyStructure()).data); }
    catch { setError("Impossible de charger les informations de votre structure."); }
    finally { setLoading(false); }
  }, []);

  const handleLogoUploaded = useCallback(async (file: StoredFileView) => {
    setLogoError(""); setLogoBusy(true);
    try { await setMyLogo(file.id); await fetch(); }
    catch (err) { setLogoError(err instanceof ApiError ? err.message : "Échec de la mise à jour du logo."); }
    finally { setLogoBusy(false); }
  }, [fetch]);

  const handleLogoRemove = useCallback(async () => {
    setLogoError(""); setLogoBusy(true);
    try { await removeMyLogo(); await fetch(); }
    catch (err) { setLogoError(err instanceof ApiError ? err.message : "Échec de la suppression du logo."); }
    finally { setLogoBusy(false); }
  }, [fetch]);

  // Chargement initial, déclenché après le premier rendu
  useEffect(() => { void Promise.resolve().then(fetch); }, [fetch]);

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><LoadingSpinner /></div>;
  if (error || !structure) return <div className="max-w-2xl mx-auto mt-12"><div className="flex gap-3 p-4 rounded-2xl bg-danger-soft border border-danger/30 text-danger text-sm"><AlertCircle className="w-5 h-5" />{error || "Structure introuvable"}</div></div>;

  if (structure.type === "PHARMACIE") {
    return (
      <MaPharmacie
        structure={structure}
        peutModifier={peutModifier}
        peutGererEquipe={peutGererEquipe}
        peutVoirEquipe={peutVoirEquipe}
        onStructureModifiee={(maj) => setStructure((prev) => (prev ? { ...prev, ...maj } : prev))}
        logo={{ occupe: logoBusy, erreur: logoError, onEnvoye: handleLogoUploaded, onSupprimer: handleLogoRemove }}
      />
    );
  }

  const medecins = structure.membres.filter(m => m.role === "MEDECIN");
  const pharmaciens = structure.membres.filter(m => m.role === "PHARMACIEN");
  const actifs = structure.membres.filter(m => m.isActive);
  const donutData = [
    { label: "Médecins", value: medecins.length, color: "var(--mc-action)" },
    { label: "Pharmaciens", value: pharmaciens.length, color: "var(--mc-succes)" },
  ].filter(d => d.value > 0);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-surface-alt border border-bordure p-6 sm:p-8">
        <div className="relative flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-action-soft text-texte-action flex items-center justify-center flex-shrink-0 overflow-hidden">
              <ImageWithFallback
                src={structure.logoUrl}
                alt={`Logo de ${structure.nom}`}
                className="w-full h-full object-cover"
                fallback={<Building2 className="w-7 h-7" />}
              />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-surface text-texte-discret border border-bordure">{TYPE_LABEL[structure.type]}</span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${structure.isActive ? "bg-succes-soft text-succes" : "bg-neutre-soft text-neutre"}`}>{structure.isActive ? "Active" : "Inactive"}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-texte">{structure.nom}</h1>
              {(structure.ville || structure.adresse) && (
                <div className="flex items-center gap-1.5 mt-1 text-sm text-texte-discret"><MapPin className="w-3.5 h-3.5" />{[structure.ville, structure.adresse].filter(Boolean).join(" · ")}</div>
              )}
            </div>
          </div>
          {user?.role === 'STRUCTURE_ADMIN' && (
            <div className="flex flex-col items-start sm:items-end gap-2">
              <button onClick={() => setShowEdit(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-texte-discret border border-bordure hover:border-action hover:text-texte transition-all">
                <Edit3 className="w-4 h-4" />Modifier
              </button>
              <div className="flex flex-col items-start sm:items-end gap-1">
                <FileUpload
                  visibility="public"
                  prefix="logos"
                  accept="image/jpeg,image/png,image/webp"
                  maxSizeMb={5}
                  label={structure.logoUrl ? "Changer le logo" : "Ajouter un logo"}
                  onUploaded={handleLogoUploaded}
                  disabled={logoBusy}
                />
                {structure.logoUrl && (
                  <button type="button" onClick={handleLogoRemove} disabled={logoBusy} className="text-xs text-danger hover:underline disabled:opacity-50">
                    Supprimer le logo
                  </button>
                )}
                {logoBusy && <span className="text-xs text-texte-discret">Mise à jour…</span>}
                {logoError && <span role="alert" className="text-xs text-danger">{logoError}</span>}
              </div>
            </div>
          )}
        </div>
        <div className="relative mt-4 flex flex-wrap gap-4">
          {structure.email && <div className="flex items-center gap-2 text-sm text-texte-discret"><Mail className="w-4 h-4 text-texte-discret" />{structure.email}</div>}
          {structure.telephone && <div className="flex items-center gap-2 text-sm text-texte-discret"><Phone className="w-4 h-4 text-texte-discret" />{structure.telephone}</div>}
        </div>
        {structure.description && <p className="relative mt-3 text-sm text-texte-discret max-w-2xl">{structure.description}</p>}
      </div>

      {/* Stats */}
      <section>
        <h2 className="text-lg font-semibold text-texte mb-4">Vue d&apos;ensemble</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Membres total" value={structure.membres.length} icon={<Users className="w-5 h-5" />} iconColor="text-texte-action" iconBg="bg-action-soft" />
          <StatCard label="Médecins" value={medecins.length} icon={<Stethoscope className="w-5 h-5" />} iconColor="text-texte-action" iconBg="bg-action-soft" />
          <StatCard label="Pharmaciens" value={pharmaciens.length} icon={<Pill className="w-5 h-5" />} iconColor="text-texte-action" iconBg="bg-action-soft" />
          <StatCard label="Membres actifs" value={actifs.length} icon={<Activity className="w-5 h-5" />} iconColor="text-texte-action" iconBg="bg-action-soft" />
        </div>
      </section>

      {/* Chart + Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface border border-bordure rounded-2xl p-6">
          <h3 className="text-base font-semibold text-texte mb-6">Composition de l&apos;équipe</h3>
          {donutData.length > 0
            ? <DonutChart data={donutData} centerLabel={String(structure.membres.length)} centerSub="membres" size={160} thickness={28} />
            : <div className="flex flex-col items-center justify-center h-32 text-texte-discret text-sm"><Users className="w-8 h-8 mb-2 opacity-30" /><p>Aucun membre encore</p></div>
          }
        </div>
        <div className="bg-surface border border-bordure rounded-2xl p-6">
          <h3 className="text-base font-semibold text-texte mb-4">Actions rapides</h3>
          <div className="space-y-3">
            <Link href="/dashboard/membres" className="group flex items-center gap-3 p-4 rounded-xl bg-surface-alt border border-bordure hover:border-action transition-all">
              <Users className="w-5 h-5 text-texte-action" />
              <div>
                <p className="text-sm font-medium text-texte">
                  {user?.role === 'STRUCTURE_ADMIN' ? "Gérer l'équipe" : "Voir l'équipe"}
                </p>
                <p className="text-xs text-texte-discret">
                  {user?.role === 'STRUCTURE_ADMIN' ? "Ajouter médecins & pharmaciens" : "Consulter la liste des membres"}
                </p>
              </div>
            </Link>
          </div>
          {structure.admin && (
            <div className="mt-6 pt-4 border-t border-bordure">
              <p className="text-xs text-texte-discret mb-2">Administrateur</p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-surface-alt flex items-center justify-center">
                  <span className="text-xs font-bold text-texte-discret">{structure.admin.prenom[0]}{structure.admin.nom[0]}</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-texte">{structure.admin.prenom} {structure.admin.nom}</p>
                  <p className="text-xs text-texte-discret">{structure.admin.email}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {showEdit && (
        <StructureModal 
          mode="edit" 
          structure={structure} 
          onClose={() => setShowEdit(false)} 
          onSuccess={fetch} 
        />
      )}
    </div>
  );
}
