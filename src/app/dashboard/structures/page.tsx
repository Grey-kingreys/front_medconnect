"use client";
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { messageErreurPour } from "@/hooks/useToast";
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Mail,
  CheckCircle2,
  Clock,
  XCircle,
  Send,
  Power,
  AlertCircle,
  Loader2,
  MapPin,
  Phone,
  Map as MapIcon,
  LayoutGrid,
  Trash2,
} from "lucide-react";
import {
  getStructures,
  toggleStructureActive,
  resendStructureInvitation,
  Structure,
  StructureType,
} from "@/lib/api_admin";
import { ui } from "@/theme/ui";
import { StructureModal } from "@/components/modals/StructureModal";
import { StructureDeleteModal } from "@/components/modals/StructureDeleteModal";
import GlobePicker from "@/components/GlobePicker";

// ─── Constants ──────────────────────────────────────────────────

const TYPE_LABELS: Record<StructureType, string> = {
  HOPITAL: "Hôpital",
  CLINIQUE: "Clinique",
  PHARMACIE: "Pharmacie",
};

const TYPE_COLORS: Record<StructureType, { bg: string; text: string; dot: string }> = {
  HOPITAL: { bg: "bg-action-soft", text: "text-texte-action", dot: "bg-action" },
  CLINIQUE: { bg: "bg-attention-soft", text: "text-attention-texte", dot: "bg-attention" },
  PHARMACIE: { bg: "bg-succes-soft", text: "text-succes-texte", dot: "bg-succes" },
};



// ─── Structures Page ─────────────────────────────────────────────

export default function StructuresPage() {
  const [structures, setStructures] = useState<Structure[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | StructureType>("ALL");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "CONFIGURED" | "PENDING" | "INACTIVE">("ALL");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [selectedStructure, setSelectedStructure] = useState<Structure | null>(null);
  const [structureToDelete, setStructureToDelete] = useState<Structure | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getStructures();
      setStructures(res.data);
    } catch {
      setError("Impossible de charger les structures.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement initial de la liste, dette préexistante
    fetchData();
  }, [fetchData]);

  const handleToggleActive = async (s: Structure) => {
    setActionLoading(s.id + "-toggle");
    try {
      await toggleStructureActive(s.id);
      showToast(`Structure ${s.isActive ? "désactivée" : "activée"} avec succès`);
      fetchData();
    } catch {
      showToast("Erreur lors de la modification", false);
    } finally {
      setActionLoading(null);
    }
  };

  const handleResend = async (s: Structure) => {
    setActionLoading(s.id + "-resend");
    try {
      await resendStructureInvitation(s.id);
      showToast(`Invitation renvoyée à ${s.email}`);
    } catch (err) {
      showToast(messageErreurPour(err, "L'invitation n'a pas pu être envoyée. Réessayez dans quelques instants."), false);
    } finally {
      setActionLoading(null);
    }
  };

  // Filtered list
  const filtered = structures.filter((s) => {
    const matchSearch =
      s.nom.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      (s.ville ?? "").toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === "ALL" || s.type === filterType;
    const matchStatus =
      filterStatus === "ALL" ||
      (filterStatus === "CONFIGURED" && s.isConfigured && s.isActive) ||
      (filterStatus === "PENDING" && !s.isConfigured) ||
      (filterStatus === "INACTIVE" && !s.isActive);
    return matchSearch && matchType && matchStatus;
  });

  // Stats summary
  const stats = {
    total: structures.length,
    hopitaux: structures.filter((s) => s.type === "HOPITAL").length,
    cliniques: structures.filter((s) => s.type === "CLINIQUE").length,
    pharmacies: structures.filter((s) => s.type === "PHARMACIE").length,
    configured: structures.filter((s) => s.isConfigured).length,
    pending: structures.filter((s) => !s.isConfigured).length,
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">

      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all animate-slide-up ${
            toast.ok
              ? "bg-action-soft border border-action/30 text-texte-action"
              : "bg-danger-soft border border-danger/30 text-danger"
          }`}
        >
          {toast.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold text-texte"
          >
            Structures de santé
          </h1>
          <p className="text-sm text-texte-discret mt-1">
            Gérez hôpitaux, cliniques et pharmacies de la plateforme
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-surface border border-bordure rounded-xl p-1 mr-2">
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-lg transition-all ${viewMode === "list" ? "bg-action text-on-action" : "text-texte-discret hover:text-texte"}`}
              title="Vue liste"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("map")}
              className={`p-1.5 rounded-lg transition-all ${viewMode === "map" ? "bg-action text-on-action" : "text-texte-discret hover:text-texte"}`}
              title="Vue carte"
            >
              <MapIcon className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={() => fetchData()}
            className="p-2.5 rounded-xl text-texte-discret border border-bordure hover:text-texte hover:bg-surface-alt transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className={ui.bouton.primaire}
          >
            <Plus className="w-4 h-4" />
            Nouvelle structure
          </button>
        </div>
      </div>

      {/* Mini Stats */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {[
          { label: "Total", value: stats.total, color: "text-texte" },
          { label: "Hôpitaux", value: stats.hopitaux, color: "text-texte-action" },
          { label: "Cliniques", value: stats.cliniques, color: "text-texte-action" },
          { label: "Pharmacies", value: stats.pharmacies, color: "text-succes-texte" },
          { label: "Configurées", value: stats.configured, color: "text-texte-action" },
          { label: "En attente", value: stats.pending, color: "text-attention-texte" },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-surface border border-bordure rounded-xl p-3 text-center"
          >
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-texte-discret mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
          <input
            type="text"
            placeholder="Rechercher par nom, email, ville..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-surface border border-bordure rounded-xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-action/30 text-sm transition-all"
          />
        </div>

        <div className="flex gap-2">
          {(["ALL", "HOPITAL", "CLINIQUE", "PHARMACIE"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                filterType === t
                  ? "bg-action-soft text-texte-action border border-action/30"
                  : "text-texte-discret border border-bordure hover:text-texte-discret"
              }`}
            >
              {t === "ALL" ? "Tous" : TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          {(["ALL", "CONFIGURED", "PENDING", "INACTIVE"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                filterStatus === s
                  ? "bg-action-soft text-texte-action border border-action/30"
                  : "text-texte-discret border border-bordure hover:text-texte-discret"
              }`}
            >
              {s === "ALL" ? "Tout statut" : s === "CONFIGURED" ? "Actives" : s === "PENDING" ? "En attente" : "Inactives"}
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-danger-soft border border-danger/30 text-danger text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Content */}
      {viewMode === "list" ? (
        <div className="bg-surface border border-bordure rounded-2xl overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <LoadingSpinner />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-texte-discret">
              <Building2 className="w-10 h-10 mb-3 opacity-30" />
              <p className="text-sm">Aucune structure trouvée</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-bordure">
                    {["Structure", "Type", "Email", "Localisation", "Statut", "Actions"].map((h) => (
                      <th
                        key={h}
                        className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-texte-discret"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordure">
                  {filtered.map((s) => {
                    const typeStyle = TYPE_COLORS[s.type];
                    const isTogglingActive = actionLoading === s.id + "-toggle";
                    const isResending = actionLoading === s.id + "-resend";

                    return (
                      <tr key={s.id} className="hover:bg-surface-alt transition-colors">
                        {/* Name */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${typeStyle.bg}`}
                            >
                              <Building2 className={`w-4 h-4 ${typeStyle.text}`} />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-texte">{s.nom}</p>
                              {s.admin && (
                                <p className="text-xs text-texte-discret">
                                  Admin: {s.admin.prenom} {s.admin.nom}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Type */}
                        <td className="px-5 py-4">
                          <span className={`flex items-center gap-1.5 text-xs font-medium ${typeStyle.text}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${typeStyle.dot}`} />
                            {TYPE_LABELS[s.type]}
                          </span>
                        </td>

                        {/* Email */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-texte-discret flex-shrink-0" />
                            <span className="text-xs text-texte-discret truncate max-w-[160px]">{s.email}</span>
                          </div>
                          {s.telephone && (
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <Phone className="w-3 h-3 text-texte flex-shrink-0" />
                              <span className="text-xs text-texte-discret">{s.telephone}</span>
                            </div>
                          )}
                        </td>

                        {/* Localisation */}
                        <td className="px-5 py-4">
                          {s.ville || s.adresse ? (
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-texte-discret flex-shrink-0" />
                              <span className="text-xs text-texte-discret">
                                {[s.ville, s.adresse].filter(Boolean).join(" · ")}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-texte">-</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-5 py-4">
                          <div className="flex flex-col gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full w-fit ${
                                s.isConfigured
                                  ? "bg-action-soft text-texte-action"
                                  : "bg-attention-soft text-attention-texte"
                              }`}
                            >
                              {s.isConfigured ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              {s.isConfigured ? "Configurée" : "En attente"}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full w-fit ${
                                s.isActive
                                  ? "bg-succes-soft text-succes-texte"
                                  : "bg-surface-alt text-texte-discret"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${s.isActive ? "bg-succes" : "bg-surface-alt"}`}
                              />
                              {s.isActive ? "Active" : "Inactive"}
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            {/* Resend invitation */}
                            {!s.isConfigured && (
                              <button
                                type="button"
                                onClick={() => handleResend(s)}
                                disabled={!!actionLoading}
                                title="Renvoyer l'invitation"
                                className="p-2 rounded-lg text-texte-discret hover:text-texte-action hover:bg-action-soft transition-all disabled:opacity-50"
                              >
                                {isResending ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Send className="w-4 h-4" />
                                )}
                              </button>
                            )}

                            {/* Toggle active */}
                            <button
                              type="button"
                              onClick={() => handleToggleActive(s)}
                              disabled={!!actionLoading}
                              title={s.isActive ? "Désactiver" : "Activer"}
                              className={`p-2 rounded-lg transition-all disabled:opacity-50 ${
                                s.isActive
                                  ? "text-texte-discret hover:text-danger hover:bg-danger-soft"
                                  : "text-texte-discret hover:text-texte-action hover:bg-action-soft"
                              }`}
                            >
                              {isTogglingActive ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : s.isActive ? (
                                <XCircle className="w-4 h-4" />
                              ) : (
                                <Power className="w-4 h-4" />
                              )}
                            </button>

                            {/* Delete structure */}
                            <button
                              type="button"
                              onClick={() => setStructureToDelete(s)}
                              disabled={!!actionLoading}
                              title="Supprimer la structure"
                              className="p-2 rounded-lg text-texte-discret hover:text-danger hover:bg-danger-soft transition-all disabled:opacity-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer count */}
          {!loading && filtered.length > 0 && (
            <div className="px-5 py-3 border-t border-bordure text-xs text-texte-discret">
              {filtered.length} structure{filtered.length > 1 ? "s" : ""} affichée{filtered.length > 1 ? "s" : ""}
              {structures.length !== filtered.length && ` sur ${structures.length}`}
            </div>
          )}
        </div>
      ) : (
        <div className="relative h-[600px] rounded-3xl overflow-hidden border border-bordure">
          <GlobePicker
            structures={filtered
              .filter(s => s.latitude != null && s.longitude != null)
              .map(s => ({
                id: s.id,
                lat: s.latitude!,
                lng: s.longitude!,
                label: s.nom,
                type: s.type
              }))}
            onStructureClick={(id) => {
              const s = structures.find(x => x.id === id);
              if (s) setSelectedStructure(s);
            }}
            className="w-full h-full rounded-none"
          />
          
          {/* Legend Overlay */}
          <div className="absolute left-6 bottom-6 space-y-2 pointer-events-none">
            <div className="p-4 bg-surface border border-bordure rounded-2xl flex flex-col gap-3 pointer-events-auto">
              <p className="text-[10px] font-bold uppercase tracking-widest text-texte-discret mb-1">Légende</p>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-xs text-texte font-medium">
                  <div className="w-3 h-3 rounded-full bg-action" />
                  <span>Hôpitaux ({filtered.filter(s => s.type === "HOPITAL").length})</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-texte font-medium">
                  <div className="w-3 h-3 rounded-full bg-attention" />
                  <span>Cliniques ({filtered.filter(s => s.type === "CLINIQUE").length})</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-texte font-medium">
                  <div className="w-3 h-3 rounded-full bg-succes" />
                  <span>Pharmacies ({filtered.filter(s => s.type === "PHARMACIE").length})</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <StructureModal
          mode="create"
          onClose={() => setShowCreateModal(false)}
          onSuccess={fetchData}
        />
      )}

      {/* View Modal */}
      {selectedStructure && (
        <StructureModal
          mode="view"
          structure={selectedStructure}
          onClose={() => setSelectedStructure(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {structureToDelete && (
        <StructureDeleteModal
          structure={structureToDelete}
          onClose={() => setStructureToDelete(null)}
          onDeleted={fetchData}
        />
      )}
    </div>
  );
}
