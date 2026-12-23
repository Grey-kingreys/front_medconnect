"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/set-state-in-effect */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  Users, Plus, Search, RefreshCw, CheckCircle2, XCircle, Trash2,
  AlertCircle, Loader2, X, ChevronDown, Shield, Power, ShieldCheck,
} from "lucide-react";
import {
  getUsers, getUserStats, createUser, toggleUserActive, deleteUser,
  AdminUser, UserStats,
} from "@/lib/api_admin";
import { ui } from "@/theme/ui";
import { UserModal } from "@/components/modals/UserModal";
import { DeleteConfirmModal } from "@/components/modals/DeleteConfirmModal";

// ─── Constants ──────────────────────────────────────────────────

const ROLE_LABELS: Record<string, string> = {
  PATIENT: "Patient",
  MEDECIN: "Médecin",
  PHARMACIEN: "Pharmacien",
  STRUCTURE_ADMIN: "Admin Structure",
  ADMIN: "Administrateur",
  SUPER_ADMIN: "Super Admin",
};

const ROLE_COLORS: Record<string, { bg: string; text: string }> = {
  PATIENT: { bg: "bg-action-soft", text: "text-texte-action" },
  MEDECIN: { bg: "bg-action-soft", text: "text-texte-action" },
  PHARMACIEN: { bg: "bg-succes-soft", text: "text-succes-texte" },
  STRUCTURE_ADMIN: { bg: "bg-attention-soft", text: "text-attention-texte" },
  ADMIN: { bg: "bg-action-soft", text: "text-texte-action" },
  SUPER_ADMIN: { bg: "bg-danger-soft", text: "text-danger" },
};

// Roles that admin can create (not SUPER_ADMIN)
const CREATABLE_ROLES = ["PATIENT", "MEDECIN", "PHARMACIEN", "ADMIN"];



// ─── Utilisateurs Page ───────────────────────────────────────────

export default function UtilisateursPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSuperAdminModal, setShowSuperAdminModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [usersRes, statsRes] = await Promise.all([getUsers(), getUserStats()]);
      setUsers(usersRes.data);
      setUserStats(statsRes.data);
    } catch {
      setError("Impossible de charger les utilisateurs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggle = async (u: AdminUser) => {
    setActionLoading(u.id + "-toggle");
    try {
      await toggleUserActive(u.id);
      showToast(`Compte ${u.isActive ? "désactivé" : "activé"} avec succès`);
      fetchData();
    } catch {
      showToast("Erreur lors de la modification", false);
    } finally {
      setActionLoading(null);
    }
  };

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch =
      u.nom.toLowerCase().includes(q) ||
      u.prenom.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q);
    const matchRole = filterRole === "ALL" || u.role === filterRole;
    const matchStatus =
      filterStatus === "ALL" ||
      (filterStatus === "ACTIVE" && u.isActive) ||
      (filterStatus === "INACTIVE" && !u.isActive);
    return matchSearch && matchRole && matchStatus;
  });

  const allRoles = ["ALL", "PATIENT", "MEDECIN", "PHARMACIEN", "STRUCTURE_ADMIN", "ADMIN"];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">

      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium animate-slide-up ${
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
            Utilisateurs
          </h1>
          <p className="text-sm text-texte-discret mt-1">
            {userStats?.total ?? "-"} comptes inscrits sur la plateforme
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={fetchData} className="p-2.5 rounded-xl text-texte-discret border border-bordure hover:text-texte hover:bg-surface-alt transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
          {isSuperAdmin && (
            <button
              onClick={() => setShowSuperAdminModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-danger border border-danger/30 bg-danger-soft hover:bg-danger-soft transition-all"
            >
              <ShieldCheck className="w-4 h-4" />
              Créer Super Admin
            </button>
          )}
          {!isSuperAdmin && (
            <button
              onClick={() => setShowCreateModal(true)}
              className={ui.bouton.primaire}
            >
              <Plus className="w-4 h-4" />
            Nouvel utilisateur
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      {userStats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Total", value: userStats.total, color: "text-texte" },
            { label: "Actifs", value: userStats.actifs, color: "text-texte-action" },
            { label: "Inactifs", value: userStats.inactifs, color: "text-danger" },
            {
              label: "Patients",
              value: userStats.parRole.find((r) => r.role === "PATIENT")?._count ?? 0,
              color: "text-texte-action",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="bg-surface border border-bordure rounded-xl p-3.5"
            >
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-texte-discret mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
          <input
            type="text"
            placeholder="Rechercher par nom, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-surface border border-bordure rounded-xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-action/30 text-sm transition-all"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {allRoles.map((r) => (
            <button
              key={r}
              onClick={() => setFilterRole(r)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                filterRole === r
                  ? "bg-action-soft text-texte-action border border-action/30"
                  : "text-texte-discret border border-bordure hover:text-texte-discret"
              }`}
            >
              {r === "ALL" ? "Tous" : ROLE_LABELS[r]}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {(["ALL", "ACTIVE", "INACTIVE"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                filterStatus === s
                  ? "bg-action-soft text-texte-action border border-action/30"
                  : "text-texte-discret border border-bordure hover:text-texte-discret"
              }`}
            >
              {s === "ALL" ? "Tout" : s === "ACTIVE" ? "Actifs" : "Inactifs"}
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

      {/* Table */}
      <div className="bg-surface border border-bordure rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <LoadingSpinner />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-texte-discret">
            <Users className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">Aucun utilisateur trouvé</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-bordure">
                  {["Utilisateur", "Email", "Rôle", "Structure", "Statut", "Inscrit le", "Actions"].map((h) => (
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
                {filtered.map((u) => {
                  const roleStyle = ROLE_COLORS[u.role] ?? { bg: "bg-surface-alt", text: "text-texte-discret" };
                  const initials = `${u.prenom[0] ?? ""}${u.nom[0] ?? ""}`.toUpperCase();
                  const isToggling = actionLoading === u.id + "-toggle";

                  return (
                    <tr key={u.id} className="hover:bg-surface-alt transition-colors">
                      {/* Name */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl ${roleStyle.bg} flex items-center justify-center flex-shrink-0`}>
                            <span className={`text-xs font-bold ${roleStyle.text}`}>{initials}</span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-texte">
                              {u.prenom} {u.nom}
                            </p>
                            {u.telephone && (
                              <p className="text-xs text-texte-discret">{u.telephone}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="px-5 py-4">
                        <span className="text-xs text-texte-discret truncate max-w-[180px] block">{u.email}</span>
                      </td>

                      {/* Role */}
                      <td className="px-5 py-4">
                        <span className={`flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-lg w-fit ${roleStyle.bg} ${roleStyle.text}`}>
                          <Shield className="w-3 h-3" />
                          {ROLE_LABELS[u.role] ?? u.role}
                        </span>
                      </td>

                      {/* Structure */}
                      <td className="px-5 py-4">
                        {u.structure ? (
                          <span className="text-xs text-texte-discret">{u.structure.nom}</span>
                        ) : (
                          <span className="text-xs text-texte">-</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full ${
                            u.isActive
                              ? "bg-action-soft text-texte-action"
                              : "bg-surface-alt text-texte-discret"
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? "bg-action" : "bg-surface-alt"}`} />
                          {u.isActive ? "Actif" : "Inactif"}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="px-5 py-4">
                        <span className="text-xs text-texte-discret">
                          {new Date(u.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          {/* Toggle */}
                          <button
                            onClick={() => handleToggle(u)}
                            disabled={!!actionLoading || (u.role === "SUPER_ADMIN" && u.id === user?.id)}
                            title={u.isActive ? "Désactiver" : "Activer"}
                            className={`p-2 rounded-lg transition-all disabled:opacity-30 ${
                              u.isActive
                                ? "text-texte-discret hover:text-danger hover:bg-danger-soft"
                                : "text-texte-discret hover:text-texte-action hover:bg-action-soft"
                            }`}
                          >
                            {isToggling ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : u.isActive ? (
                              <XCircle className="w-4 h-4" />
                            ) : (
                              <Power className="w-4 h-4" />
                            )}
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeleteTarget(u)}
                            disabled={u.role === "SUPER_ADMIN" && u.id === user?.id}
                            title="Supprimer"
                            className="p-2 rounded-lg text-texte-discret hover:text-danger hover:bg-danger-soft transition-all disabled:opacity-30"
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

        {!loading && filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-bordure text-xs text-texte-discret">
            {filtered.length} utilisateur{filtered.length > 1 ? "s" : ""} affiché{filtered.length > 1 ? "s" : ""}
            {users.length !== filtered.length && ` sur ${users.length}`}
          </div>
        )}
      </div>

      {/* Modals */}
      {showCreateModal && (
        <UserModal mode="create_admin_user" onClose={() => setShowCreateModal(false)} onSuccess={fetchData} />
      )}
      {showSuperAdminModal && (
        <UserModal mode="create_super_admin" onClose={() => setShowSuperAdminModal(false)} onSuccess={fetchData} />
      )}
      <DeleteConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteUser(deleteTarget.id);
          fetchData();
        }}
        title="Supprimer l'utilisateur ?"
        description={
          <>
            Êtes-vous sûr de vouloir supprimer <strong>{deleteTarget?.prenom} {deleteTarget?.nom}</strong> ? Cette action est irréversible.
          </>
        }
      />
    </div>
  );
}
