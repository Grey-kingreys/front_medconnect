import { useState } from "react";
import { X, AlertCircle, AlertTriangle, CheckCircle2, Loader2, Save, Send, Mail, ChevronDown } from "lucide-react";
import {
  createStructure,
  invitationNonEnvoyee,
  resendStructureInvitation,
  StructureType,
  type StructureCreee,
} from "@/lib/api_admin";
import { updateMyStructure } from "@/lib/api_structure";
import { ApiError } from "@/lib/api_auth";
import { MapModal } from "./MapModal";
import { useDialogA11y } from "@/hooks/useDialogA11y";
import { messageErreurPour } from "@/hooks/useToast";
import { lireHoraires } from "@/lib/horaires_structure";
import { Navigation } from "lucide-react";

type StructureModalMode = "create" | "edit" | "view";

interface StructureModalProps {
  mode: StructureModalMode;
  // Dette de typage préexistante (point 21), conservée pour ne pas changer les appelants.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  structure?: any; // Generic any to handle both Structure and MyStructure types
  onClose: () => void;
  onSuccess?: () => void;
}

export function StructureModal({ mode, structure, onClose, onSuccess }: StructureModalProps) {
  const [form, setForm] = useState({
    nom: structure?.nom || "",
    type: structure?.type || "HOPITAL" as StructureType,
    email: structure?.email || "",
    telephone: structure?.telephone || "",
    ville: structure?.ville || "",
    adresse: structure?.adresse || "",
    description: structure?.description || "",
    latitude: structure?.latitude,
    longitude: structure?.longitude,
    horaires: structure?.horaires || "{}",
    estDeGarde: structure?.estDeGarde || false,
    estOuvertManuel: structure?.estOuvertManuel, // can be true, false or null (undefined)
  });

  // Parse JSON horaires or fallback to default
  const getInitialSchedule = () => lireHoraires(structure?.horaires);

  const [schedule, setSchedule] = useState<Record<string, string>>(getInitialSchedule());
  const [showMap, setShowMap] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [structureSansInvitation, setStructureSansInvitation] = useState<StructureCreee | null>(null);
  const [renvoiEnCours, setRenvoiEnCours] = useState(false);
  const [renvoiErreur, setRenvoiErreur] = useState("");
  const [renvoiReussi, setRenvoiReussi] = useState(false);
  // Échap est laissé à la carte quand elle est ouverte par-dessus.
  const { dialogProps, titleId } = useDialogA11y({
    isOpen: true,
    onClose,
    closeOnEscape: !saving && !showMap && !renvoiEnCours,
  });

  const renvoyerInvitation = async () => {
    if (!structureSansInvitation) return;
    setRenvoiEnCours(true);
    setRenvoiErreur("");
    try {
      await resendStructureInvitation(structureSansInvitation.id);
      setRenvoiReussi(true);
    } catch (err) {
      setRenvoiErreur(messageErreurPour(err, "L'invitation n'a pas pu être envoyée. Réessayez dans quelques instants."));
    } finally {
      setRenvoiEnCours(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      if (mode === "create") {
        const res = await createStructure({
          nom: form.nom,
          type: form.type as StructureType,
          email: form.email,
          telephone: form.telephone || undefined,
          adresse: form.adresse || undefined,
          ville: form.ville || undefined,
          latitude: form.latitude,
          longitude: form.longitude,
          horaires: JSON.stringify(schedule),
          estDeGarde: form.estDeGarde,
        });
        if (invitationNonEnvoyee(res)) {
          // Structure créée mais email non parti : la liste se rafraîchit, la fenêtre reste ouverte
          onSuccess?.();
          setStructureSansInvitation(res.data);
          return;
        }
      } else {
        await updateMyStructure({
          nom: form.nom,
          telephone: form.telephone || undefined,
          ville: form.ville || undefined,
          adresse: form.adresse || undefined,
          description: form.description || undefined,
          latitude: form.latitude,
          longitude: form.longitude,
          horaires: JSON.stringify(schedule),
          estDeGarde: form.estDeGarde,
          estOuvertManuel: form.estOuvertManuel,
        });
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Une erreur est survenue");
    } finally {
      setSaving(false);
    }
  };

  const cls = "w-full px-4 py-3 bg-surface border border-bordure rounded-xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-action text-sm transition-all";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-texte/50" onClick={onClose} aria-hidden="true" />
      <div
        {...dialogProps}
        className="relative w-full max-w-2xl bg-surface border border-bordure rounded-3xl overflow-hidden animate-slide-up max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-shrink-0 flex items-center justify-between p-5 bg-surface border-b border-bordure">
          <div>
            <h2 id={titleId} className="text-lg font-semibold text-texte">
              {structureSansInvitation
                ? "Structure créée"
                : mode === "create" ? "Créer une structure" : mode === "edit" ? "Modifier la structure" : "Détails de la structure"}
            </h2>
            {mode === "create" && !structureSansInvitation && (
              <p className="text-xs text-texte-discret mt-0.5">Un email d&apos;invitation sera envoyé automatiquement</p>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="p-2 rounded-lg text-texte-discret hover:text-texte hover:bg-surface-alt transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        {structureSansInvitation ? (
          <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-4 bg-surface">
            {!renvoiReussi ? (
              <div role="alert" className="flex items-start gap-3 p-4 rounded-xl border border-attention text-sm text-attention-texte">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold">Structure créée, mais l&apos;email d&apos;invitation n&apos;a pas pu être envoyé.</p>
                  <p>
                    La structure <strong>{structureSansInvitation.nom}</strong> est bien enregistrée. Renvoyez l&apos;invitation à{" "}
                    <strong>{structureSansInvitation.email}</strong> maintenant, ou plus tard depuis la liste des structures.
                  </p>
                </div>
              </div>
            ) : (
              <div role="status" className="flex items-start gap-3 p-4 rounded-xl border border-action text-sm text-texte-action">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <p className="font-semibold">Invitation envoyée à {structureSansInvitation.email}.</p>
              </div>
            )}

            {renvoiErreur && (
              <div role="alert" className="flex items-center gap-3 p-3 rounded-xl bg-danger-soft border border-danger text-danger text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{renvoiErreur}</span>
              </div>
            )}

            <div className="flex gap-3 pt-3 mt-2 border-t border-bordure flex-shrink-0">
              {renvoiReussi ? (
                <button type="button" onClick={onClose} className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-texte bg-surface-alt border border-bordure hover:bg-bordure transition-all">
                  Fermer
                </button>
              ) : (
                <>
                  <button type="button" onClick={onClose} className="flex-1 px-4 py-3 rounded-xl text-sm font-medium text-texte-discret border border-bordure hover:bg-surface-alt transition-all">
                    Fermer
                  </button>
                  <button type="button" onClick={renvoyerInvitation} disabled={renvoiEnCours} className="flex-[2] group relative flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-on-action overflow-hidden disabled:opacity-60">
                    <span className="absolute inset-0 bg-action group-hover:bg-action-hover transition-colors" />
                    <span className="relative flex items-center gap-2">
                      {renvoiEnCours ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      {renvoiEnCours ? "Envoi en cours..." : "Renvoyer l'invitation"}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
        <form onSubmit={submit} className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-4 bg-surface">
          {mode !== "view" && error && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-danger-soft border border-danger text-danger text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-texte-discret mb-1.5">Nom <span className="text-danger">*</span></label>
              <input required disabled={mode === "view"} value={form.nom} onChange={e => setForm(p => ({ ...p, nom: e.target.value }))} className={cls} placeholder="Ex: Hôpital Donka" />
            </div>

            <div>
              <label className="block text-sm text-texte-discret mb-1.5">Type <span className="text-danger">*</span></label>
              <div className="relative">
                <select disabled={mode === "view" || mode === "edit"} value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value as StructureType }))} className={`${cls} appearance-none pr-10 cursor-pointer`}>
                  <option value="HOPITAL">Hôpital</option>
                  <option value="CLINIQUE">Clinique</option>
                  <option value="PHARMACIE">Pharmacie</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-sm text-texte-discret mb-1.5">Téléphone</label>
              <input type="tel" disabled={mode === "view"} value={form.telephone} onChange={e => setForm(p => ({ ...p, telephone: e.target.value }))} className={cls} placeholder="+224 622 000 000" />
            </div>

            <div>
              <label className="block text-sm text-texte-discret mb-1.5">Email Contact / Admin</label>
              <input disabled={mode === "view" || mode === "edit"} type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} className={cls} placeholder="admin@structure.com" />
            </div>

            <div>
              <label className="block text-sm text-texte-discret mb-1.5">Ville</label>
              <input disabled={mode === "view"} value={form.ville} onChange={e => setForm(p => ({ ...p, ville: e.target.value }))} className={cls} placeholder="Conakry" />
            </div>

            <div>
              <label className="block text-sm text-texte-discret mb-1.5">Adresse</label>
              <input disabled={mode === "view"} value={form.adresse} onChange={e => setForm(p => ({ ...p, adresse: e.target.value }))} className={cls} placeholder="Quartier, commune..." />
            </div>
          </div>

          {/* Location Trigger */}
          <div className="space-y-3 p-4 bg-surface-alt rounded-2xl border border-bordure">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-semibold text-texte">
                Position Géographique
              </label>
              {form.latitude && (
                <span className="text-[10px] font-mono text-texte-action bg-action-soft px-2 py-0.5 rounded-full">
                  Configuré
                </span>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[10px] text-texte-discret uppercase font-bold tracking-wider ml-1">Latitude</span>
                <div className="px-3 py-2 bg-surface border border-bordure rounded-lg text-xs text-texte-discret font-mono">
                  {form.latitude?.toFixed(6) || "-"}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-texte-discret uppercase font-bold tracking-wider ml-1">Longitude</span>
                <div className="px-3 py-2 bg-surface border border-bordure rounded-lg text-xs text-texte-discret font-mono">
                  {form.longitude?.toFixed(6) || "-"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowMap(true)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-surface border border-bordure rounded-xl text-sm font-medium text-texte hover:bg-surface-alt transition-all shadow-sm group"
            >
              <Navigation className="w-4 h-4 text-texte-action group-hover:scale-110 transition-transform" />
              {mode === "view" ? "Voir sur la grande carte" : form.latitude ? "Modifier la position sur la carte" : "Définir la position sur la carte"}
            </button>
          </div>

          <MapModal
            isOpen={showMap}
            onClose={() => setShowMap(false)}
            mode={mode === "view" ? "viewer" : "picker"}
            initialLat={form.latitude}
            initialLng={form.longitude}
            onLocationSelect={(lat, lng) => setForm(p => ({ ...p, latitude: lat, longitude: lng }))}
          />

          {mode === "edit" && (
            <>
              <div>
                <label className="block text-sm text-texte-discret mb-1.5">Description</label>
                <textarea rows={2} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className={`${cls} resize-none`} placeholder="Description de la structure..." />
              </div>
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-texte">Horaires d&apos;ouverture</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 p-4 bg-surface-alt rounded-2xl border border-bordure">
                  {Object.entries(schedule).map(([day, time]) => (
                    <div key={day} className="flex items-center justify-between gap-4">
                      <span className="text-xs font-medium text-texte-discret w-20">{day}</span>
                      <input 
                        type="text" 
                        value={time} 
                        onChange={e => setSchedule(prev => ({ ...prev, [day]: e.target.value }))}
                        className="flex-1 px-3 py-1.5 bg-surface border border-bordure rounded-lg text-xs text-texte focus:outline-none focus:border-action"
                        placeholder="08:00-18:00 ou Fermé"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-texte-discret ml-1">Statut d&apos;ouverture</label>
                  <div className="relative">
                    <select 
                      value={form.estOuvertManuel === null || form.estOuvertManuel === undefined ? "auto" : form.estOuvertManuel ? "open" : "closed"} 
                      onChange={e => {
                        const val = e.target.value;
                        setForm(p => ({ ...p, estOuvertManuel: val === "auto" ? null : val === "open" }));
                      }}
                      className="w-full px-4 py-2.5 bg-surface-alt border border-bordure rounded-xl text-xs font-semibold text-texte appearance-none pr-10 cursor-pointer"
                    >
                      <option value="auto">Automatique (Horaires)</option>
                      <option value="open">Forcer : Toujours Ouvert</option>
                      <option value="closed">Forcer : Toujours Fermé</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret pointer-events-none" />
                  </div>
                </div>
                
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-texte-discret ml-1">Service de Garde</label>
                  <div className="flex items-center gap-3 p-2.5 bg-surface-alt rounded-xl border border-bordure">
                    <input 
                      type="checkbox" 
                      id="estDeGarde" 
                      checked={form.estDeGarde} 
                      onChange={e => setForm(p => ({ ...p, estDeGarde: e.target.checked }))} 
                      className="w-5 h-5 rounded border-bordure bg-surface text-danger focus:ring-danger" 
                    />
                    <label htmlFor="estDeGarde" className="text-xs font-bold text-texte-discret cursor-pointer select-none flex-1">
                      En service de garde
                    </label>
                  </div>
                </div>
              </div>
            </>
          )}

          {mode === "create" && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-action-soft border border-action text-xs text-texte-discret">
              <Mail className="w-4 h-4 text-texte-action flex-shrink-0 mt-0.5" />
              <span>Un email avec un lien d&apos;invitation (valable 72h) sera envoyé à <strong className="text-texte-discret">{form.email || "l'adresse indiquée"}</strong>.</span>
            </div>
          )}

          <div className="flex gap-3 pt-3 mt-2 border-t border-bordure flex-shrink-0">
            {mode === "view" ? (
              <button type="button" onClick={onClose} className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-texte bg-surface-alt border border-bordure hover:bg-bordure transition-all">
                Fermer
              </button>
            ) : (
              <>
                <button type="button" onClick={onClose} className="flex-1 px-4 py-3 rounded-xl text-sm font-medium text-texte-discret border border-bordure hover:bg-surface-alt transition-all">
                  Annuler
                </button>
                <button type="submit" disabled={saving} className="flex-[2] group relative flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-on-action overflow-hidden disabled:opacity-60">
                  <span className="absolute inset-0 bg-action group-hover:bg-action-hover transition-colors" />
                  <span className="relative flex items-center gap-2">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (mode === "create" ? <Send className="w-4 h-4" /> : <Save className="w-4 h-4" />)}
                    {saving ? "Chargement..." : (mode === "create" ? "Créer et inviter" : "Sauvegarder")}
                  </span>
                </button>
              </>
            )}
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
