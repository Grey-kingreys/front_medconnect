"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect */
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";
import {
  Users,
  Building2,
  Activity,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Hospital,
  Plus,
  ArrowRight,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { DonutChart } from "@/components/charts/DonutChart";
import { BarChart } from "@/components/charts/BarChart";
import { StatCard } from "@/components/charts/StatCard";
import {
  getGlobalStats,
  getUserStats,
  getStructures,
  GlobalStats,
  UserStats,
  Structure,
} from "@/lib/api_admin";
import GlobePicker from "@/components/GlobePicker";
import { ui } from "@/theme/ui";
import { StructureModal } from "@/components/modals/StructureModal";

// ─── Color palette ──────────────────────────────────────────────
const STRUCTURE_COLORS: Record<string, string> = {
  HOPITAL: "var(--mc-action)",
  CLINIQUE: "var(--mc-attention)",
  PHARMACIE: "var(--mc-succes)",
};

const ROLE_COLORS: Record<string, string> = {
  PATIENT: "var(--mc-action)",
  MEDECIN: "var(--mc-succes)",
  PHARMACIEN: "var(--mc-attention)",
  STRUCTURE_ADMIN: "var(--mc-neutre)",
  ADMIN: "var(--mc-action-hover)",
  SUPER_ADMIN: "var(--mc-danger)",
};

const ROLE_LABELS: Record<string, string> = {
  PATIENT: "Patients",
  MEDECIN: "Médecins",
  PHARMACIEN: "Pharmaciens",
  STRUCTURE_ADMIN: "Admins Structure",
  ADMIN: "Administrateurs",
  SUPER_ADMIN: "Super Admins",
};

// ─── Super Admin Dashboard ───────────────────────────────────────

export default function SuperAdminDashboard() {
  const { user } = useAuth();
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [structures, setStructures] = useState<Structure[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStructure, setSelectedStructure] = useState<Structure | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError("");

    try {
      const [statsRes, userStatsRes, structuresRes] = await Promise.all([
        getGlobalStats(),
        getUserStats(),
        getStructures(),
      ]);
      setGlobalStats(statsRes.data);
      setUserStats(userStatsRes.data);
      setStructures(structuresRes.data);
    } catch {
      setError("Impossible de charger les données. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Bonjour" : hour < 18 ? "Bon après-midi" : "Bonsoir";

  // ── Donut data : structures par type ────────────────────────────
  const structureDonutData = globalStats
    ? ["HOPITAL", "CLINIQUE", "PHARMACIE"].map((type) => ({
        label: type === "HOPITAL" ? "Hôpitaux" : type === "CLINIQUE" ? "Cliniques" : "Pharmacies",
        value: globalStats.parType.find((p) => p.type === type as any)?._count ?? 0,
        color: STRUCTURE_COLORS[type],
      }))
    : [];

  // ── Bar data : utilisateurs par rôle ────────────────────────────
  const userBarData = userStats
    ? userStats.parRole
        .filter((r) => r.role !== "SUPER_ADMIN")
        .map((r) => ({
          label: ROLE_LABELS[r.role] ?? r.role,
          value: r._count,
          color: ROLE_COLORS[r.role] ?? "var(--mc-neutre)",
        }))
    : [];

  // ── Recent structures (last 5) ───────────────────────────────────
  const recentStructures = structures.slice(0, 5);

  if (loading) {
    return <LoadingSpinner message="Chargement des statistiques..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl bg-surface-alt border border-bordure p-6 sm:p-8">

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full bg-danger-soft border border-danger/30 text-danger">
                <ShieldCheck className="w-3 h-3" />
                Super Administrateur
              </span>
            </div>
            <h1
              className="text-2xl sm:text-3xl font-extrabold text-texte mb-2"
            >
              {greeting},{" "}
              <span className="text-texte-action">{user?.prenom} {user?.nom}</span>
            </h1>
            <p className="text-sm text-texte-discret max-w-xl">
              Vue d&apos;ensemble de la plateforme MedConnecte : statistiques globales et gestion des structures.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchData(true)}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-texte-discret border border-bordure hover:border-bordure hover:text-texte transition-all duration-200 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              Actualiser
            </button>
            <Link
              href="/dashboard/structures"
              className={ui.bouton.primaire}
            >
              <Plus className="w-4 h-4" />
              Nouvelle structure
            </Link>
          </div>
        </div>

        {/* Date */}
        <div className="relative mt-4 flex items-center gap-2 text-xs text-texte-discret">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {now.toLocaleDateString("fr-FR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
      </div>

      {/* ── Error ──────────────────────────────────────────────── */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-danger-soft border border-danger/30 text-danger text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
          <button
            onClick={() => fetchData()}
            className="ml-auto text-xs underline hover:no-underline"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* ── Stat Cards ─────────────────────────────────────────── */}
      <section>
        <h2
          className="text-lg font-semibold text-texte mb-4"
        >
          Vue d&apos;ensemble
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Utilisateurs total"
            value={globalStats?.totalUsers ?? "-"}
            icon={<Users className="w-5 h-5" />}
          />
          <StatCard
            label="Structures enregistrées"
            value={globalStats?.totalStructures ?? "-"}
            icon={<Building2 className="w-5 h-5" />}
          />
          <StatCard
            label="Structures configurées"
            value={globalStats?.structuresConfigurees ?? "-"}
            icon={<CheckCircle2 className="w-5 h-5" />}
            sublabel="Espace activé"
          />
          <StatCard
            label="En attente de config."
            value={globalStats?.structuresEnAttente ?? "-"}
            icon={<Clock className="w-5 h-5" />}
            sublabel="Invitation envoyée"
          />
        </div>
      </section>

      {/* ── Global Coverage Map ──────────────────────────────────── */}
      {mounted && (
        <section className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center justify-between mb-4">
            <h2
              className="text-lg font-semibold text-texte"
            >
              Couverture Globale
            </h2>
            <div className="hidden sm:flex items-center gap-4 text-[10px] uppercase tracking-widest font-bold text-texte-discret">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-action" />
                <span>Hôpitaux</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-attention" />
                <span>Cliniques</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-succes" />
                <span>Pharmacies</span>
              </div>
            </div>
          </div>
          <div className="relative h-[400px] rounded-3xl overflow-hidden border border-bordure group">
            <GlobePicker
              structures={structures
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
            
            {/* Stats Overlay */}
            <div className="absolute right-6 bottom-6 flex flex-col gap-2 pointer-events-none">
              <div className="p-4 bg-surface-alt border border-bordure rounded-2xl pointer-events-auto">
                <p className="text-[10px] text-texte-discret font-bold uppercase mb-2">Géolocalisés</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-texte">
                    {structures.filter(s => s.latitude && s.longitude).length}
                  </span>
                  <span className="text-xs text-texte-discret">sites</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Charts ─────────────────────────────────────────────── */}
      {mounted && (
        <section className="animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <h2
            className="text-lg font-semibold text-texte mb-4"
          >
            Répartition
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Donut : structures par type */}
            <div className="bg-surface border border-bordure rounded-2xl p-6">
              <h3 className="text-sm font-bold text-texte-discret uppercase tracking-wider mb-6">Structures par type</h3>
              <DonutChart
                data={globalStats?.parType.map(pt => ({
                  label: pt.type,
                  value: pt._count,
                  color: STRUCTURE_COLORS[pt.type] || "var(--mc-neutre)"
                })) || []}
                centerLabel={globalStats?.totalStructures.toString() || "0"}
                centerSub="Total"
              />
              <div className="mt-6 grid grid-cols-3 gap-2">
                {Object.entries(STRUCTURE_COLORS).map(([type, color]) => (
                  <div key={type} className="flex flex-col items-center p-2 rounded-xl bg-surface-alt border border-bordure">
                    <span className="text-[10px] font-bold text-texte-discret mb-1">{type}</span>
                    <span className="text-sm font-bold" style={{ color }}>
                      {globalStats?.parType.find(pt => pt.type === type)?._count || 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bar : utilisateurs par rôle */}
            <div className="bg-surface border border-bordure rounded-2xl p-6">
              <h3 className="text-sm font-bold text-texte-discret uppercase tracking-wider mb-6">Utilisateurs par rôle</h3>
              <BarChart
                data={userStats?.parRole.map(pr => ({
                  label: pr.role,
                  value: pr._count,
                  color: ROLE_COLORS[pr.role] || "var(--mc-neutre)"
                })) || []}
              />
              <div className="mt-4 flex items-center justify-between px-2">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-succes" />
                    <span className="text-[10px] font-medium text-texte-discret">{userStats?.actifs || 0} Actifs</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-neutre" />
                    <span className="text-[10px] font-medium text-texte-discret">{userStats?.inactifs || 0} Inactifs</span>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-texte-action">Total: {userStats?.total || 0}</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Recent Structures + Quick Actions ─────────────────── */}
      <section>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Recent Structures (2/3) */}
          <div className="lg:col-span-2 bg-surface border border-bordure rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-bordure">
              <div>
                <h3 className="text-base font-semibold text-texte">Structures récentes</h3>
                <p className="text-xs text-texte-discret mt-0.5">5 dernières enregistrées</p>
              </div>
              <Link
                href="/dashboard/structures"
                className="flex items-center gap-1.5 text-xs font-medium text-texte-action hover:text-action-hover transition-colors"
              >
                Voir tout <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-bordure">
              {recentStructures.length === 0 ? (
                <div className="p-8 text-center text-texte-discret text-sm">
                  Aucune structure enregistrée
                </div>
              ) : (
                recentStructures.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between px-6 py-4 hover:bg-surface-alt transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 bg-action-soft text-texte-action"
                        
                      >
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-texte truncate">{s.nom}</p>
                        <p className="text-xs text-texte-discret">
                          {s.type} {s.ville ? `· ${s.ville}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${
                          s.isConfigured
                            ? "bg-succes-soft text-succes-texte"
                            : "bg-attention-soft text-attention-texte"
                        }`}
                      >
                        {s.isConfigured ? "Configurée" : "En attente"}
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          s.isActive ? "bg-succes" : "bg-neutre"
                        }`}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Actions (1/3) */}
          <div className="bg-surface border border-bordure rounded-2xl p-6">
            <h3 className="text-base font-semibold text-texte mb-4">Actions rapides</h3>
            <div className="space-y-3">
              {[
                {
                  href: "/dashboard/structures",
                  icon: <Building2 className="w-5 h-5" />,
                  label: "Gérer les structures",
                  desc: "Créer, activer, inviter",
                  border: "border-action/30",
                  iconColor: "text-texte-action",
                },
                {
                  href: "/dashboard/utilisateurs",
                  icon: <Users className="w-5 h-5" />,
                  label: "Gérer les utilisateurs",
                  desc: "Comptes, rôles, accès",
                  border: "border-action/30",
                  iconColor: "text-texte-action",
                },
                {
                  href: "/dashboard/securite",
                  icon: <ShieldCheck className="w-5 h-5" />,
                  label: "Sécurité",
                  desc: "Configuration avancée",
                  border: "border-danger/30",
                  iconColor: "text-danger",
                },
              ].map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className={`group flex items-center gap-3 p-4 rounded-xl bg-surface-alt border ${action.border} transition-colors hover:bg-action-soft`}
                >
                  <span className={`${action.iconColor} flex-shrink-0`}>{action.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-texte">{action.label}</p>
                    <p className="text-xs text-texte-discret">{action.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-texte-discret transition-colors" />
                </Link>
              ))}
            </div>

            {/* Activity indicator */}
            <div className="mt-6 pt-4 border-t border-bordure">
              <div className="flex items-center gap-2 text-xs text-texte-discret">
                <Activity className="w-3.5 h-3.5 text-succes-texte" />
                <span>Plateforme opérationnelle</span>
                <span className="ml-auto w-2 h-2 rounded-full bg-succes" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* View Modal */}
      {selectedStructure && (
        <StructureModal
          mode="view"
          structure={selectedStructure}
          onClose={() => setSelectedStructure(null)}
        />
      )}
    </div>
  );
}
