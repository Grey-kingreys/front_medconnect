"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/set-state-in-effect */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  Users, Plus, Search, RefreshCw, CheckCircle2, XCircle,
  Power, AlertCircle, Loader2, Stethoscope, Pill, Mail, Phone, Trash2, Headset,
} from "lucide-react";
import { getMembres, toggleMembreActive, Membre, MembreRole } from "@/lib/api_structure";
import { UserModal } from "@/components/modals/UserModal";
import { MemberDeleteModal } from "@/components/modals/MemberDeleteModal";

const ROLE_CONFIG: Record<MembreRole, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  MEDECIN: { label: "Médecin", color: "text-texte-action", bg: "bg-action-soft", icon: <Stethoscope className="w-4 h-4" /> },
  PHARMACIEN: { label: "Pharmacien", color: "text-succes", bg: "bg-succes-soft", icon: <Pill className="w-4 h-4" /> },
  STRUCTURE_ADMIN: { label: "Admin Structure", color: "text-attention-texte", bg: "bg-attention-soft", icon: <Users className="w-4 h-4" /> },
  ACCUEIL: { label: "Accueil", color: "text-texte-action", bg: "bg-action-soft", icon: <Headset className="w-4 h-4" /> },
};



export default function MembresPage() {
  const { user, profile } = useAuth();
  const structureId = profile?.structureId ?? user?.structureId ?? "";
  const structureType = profile?.structure?.type ?? "";

  const [membres, setMembres] = useState<Membre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<"ALL" | MembreRole>("ALL");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [showCreate, setShowCreate] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<Membre | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchData = useCallback(async () => {
    if (!structureId) return;
    setLoading(true); setError("");
    try { setMembres((await getMembres(structureId)).data); }
    catch { setError("Impossible de charger l'équipe."); }
    finally { setLoading(false); }
  }, [structureId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleToggle = async (m: Membre) => {
    setActionLoading(m.id);
    try {
      await toggleMembreActive(structureId, m.id);
      showToast(`${m.prenom} ${m.nom} ${m.isActive ? "désactivé" : "activé"}`);
      fetchData();
    } catch { showToast("Erreur lors de la modification", false); }
    finally { setActionLoading(null); }
  };

  const filtered = membres.filter(m => {
    const q = search.toLowerCase();
    return (
      (m.nom.toLowerCase().includes(q) || m.prenom.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)) &&
      (filterRole === "ALL" || m.role === filterRole) &&
      (filterStatus === "ALL" || (filterStatus === "ACTIVE" ? m.isActive : !m.isActive))
    );
  });

  const stats = {
    total: membres.length,
    medecins: membres.filter(m => m.role === "MEDECIN").length,
    pharmaciens: membres.filter(m => m.role === "PHARMACIEN").length,
    actifs: membres.filter(m => m.isActive).length,
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl shadow-sm text-sm font-medium animate-slide-up ${toast.ok ? "bg-succes-soft border border-succes/30 text-succes" : "bg-danger-soft border border-danger/30 text-danger"}`}>
          {toast.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}{toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-texte">Équipe médicale</h1>
          <p className="text-sm text-texte-discret mt-1">{stats.total} membre{stats.total > 1 ? "s" : ""} dans votre structure</p>
        </div>
        <div className="flex gap-3">
          <button onClick={fetchData} className="p-2.5 rounded-xl text-texte-discret border border-bordure hover:text-texte hover:bg-surface-alt"><RefreshCw className="w-4 h-4" /></button>
          {user?.role === "STRUCTURE_ADMIN" && (
            <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-action text-on-action hover:bg-action-hover transition-colors">
              <Plus className="w-4 h-4" /><span>Ajouter un membre</span>
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Total", value: stats.total, color: "text-texte" },
          { label: "Médecins", value: stats.medecins, color: "text-texte-action" },
          { label: "Pharmaciens", value: stats.pharmaciens, color: "text-succes" },
          { label: "Actifs", value: stats.actifs, color: "text-succes" },
        ].map(s => (
          <div key={s.label} className="bg-surface border border-bordure rounded-xl p-3.5 text-center">
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-texte-discret mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
          <input type="text" placeholder="Rechercher par nom, email..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-surface border border-bordure rounded-xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-action text-sm transition-all" />
        </div>
        <div className="flex gap-2">
          {(["ALL", "MEDECIN", "ACCUEIL", "PHARMACIEN", "STRUCTURE_ADMIN"] as const).map(r => (
            <button key={r} onClick={() => setFilterRole(r)} className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${filterRole === r ? "bg-action-soft text-texte-action border border-action/30" : "text-texte-discret border border-bordure hover:text-texte"}`}>
              {r === "ALL" ? "Tous" : ROLE_CONFIG[r].label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {(["ALL", "ACTIVE", "INACTIVE"] as const).map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${filterStatus === s ? "bg-action-soft text-texte-action border border-action/30" : "text-texte-discret border border-bordure hover:text-texte"}`}>
              {s === "ALL" ? "Tout" : s === "ACTIVE" ? "Actifs" : "Inactifs"}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="flex gap-3 p-4 rounded-2xl bg-danger-soft border border-danger/30 text-danger text-sm"><AlertCircle className="w-5 h-5 flex-shrink-0" />{error}</div>}

      {/* Table */}
      <div className="bg-surface border border-bordure rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><LoadingSpinner /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-texte-discret">
            <Users className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">{membres.length === 0 ? "Aucun membre dans votre structure" : "Aucun résultat"}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-bordure">
                  {["Membre", "Email", "Rôle", "Téléphone", "Statut", "Depuis le"].map(h => (
                    <th key={h} className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-texte-discret">{h}</th>
                  ))}
                  {user?.role === "STRUCTURE_ADMIN" && <th className="px-5 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-texte-discret">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-bordure ">
                {filtered.map(m => {
                  const role = ROLE_CONFIG[m.role];
                  const initials = `${m.prenom[0] ?? ""}${m.nom[0] ?? ""}`.toUpperCase();
                  const isToggling = actionLoading === m.id;
                  return (
                    <tr key={m.id} className="hover:bg-surface-alt transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl ${role.bg} flex items-center justify-center flex-shrink-0`}>
                            <span className={`text-xs font-bold ${role.color}`}>{initials}</span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-texte">{m.prenom} {m.nom}</p>
                            {m.role === "MEDECIN" && m.specialite && (
                              <p className="text-[10px] text-texte-discret font-bold uppercase tracking-tight">{m.specialite}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-texte-discret" />
                          <span className="text-xs text-texte-discret">{m.email}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-lg w-fit ${role.bg} ${role.color}`}>
                          {role.icon}{role.label}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {m.telephone
                          ? <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-texte-discret" /><span className="text-xs text-texte-discret">{m.telephone}</span></div>
                          : <span className="text-xs text-texte">-</span>}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full ${m.isActive ? "bg-succes-soft text-succes" : "bg-surface-alt text-texte-discret"}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${m.isActive ? "bg-succes" : "bg-neutre"}`} />
                          {m.isActive ? "Actif" : "Inactif"}
                        </span>
                      </td>
                      <td className="px-5 py-4"><span className="text-xs text-texte-discret">{new Date(m.createdAt).toLocaleDateString("fr-FR")}</span></td>
                      {user?.role === "STRUCTURE_ADMIN" && (
                        <td className="px-5 py-4">
                          <button onClick={() => handleToggle(m)} disabled={!!actionLoading} title={m.isActive ? "Désactiver" : "Activer"}
                            className={`p-2 rounded-lg transition-all disabled:opacity-50 ${m.isActive ? "text-texte-discret hover:text-danger hover:bg-danger-soft" : "text-texte-discret hover:text-succes hover:bg-succes-soft"}`}>
                            {isToggling ? <Loader2 className="w-4 h-4 animate-spin" /> : m.isActive ? <XCircle className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                          </button>
                          <button onClick={() => setMemberToDelete(m)} disabled={!!actionLoading} title="Supprimer"
                            className="p-2 rounded-lg text-texte-discret hover:text-danger hover:bg-danger-soft transition-all disabled:opacity-50">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!loading && filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-bordure text-xs text-texte-discret">
            {filtered.length} membre{filtered.length > 1 ? "s" : ""}{membres.length !== filtered.length && ` sur ${membres.length}`}
          </div>
        )}
      </div>

      {showCreate && structureId && (
        <UserModal
          mode="create_membre"
          structureId={structureId}
          structureType={structureType}
          onClose={() => setShowCreate(false)}
          onSuccess={fetchData}
        />
      )}

      {memberToDelete && structureId && (
        <MemberDeleteModal
          member={memberToDelete}
          structureId={structureId}
          onClose={() => setMemberToDelete(null)}
          onDeleted={fetchData}
        />
      )}
    </div>
  );
}
