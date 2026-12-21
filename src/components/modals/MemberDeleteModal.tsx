import { useState } from "react";
import { Trash2, Loader2, AlertTriangle } from "lucide-react";
import { deleteMembre, Membre, ApiError } from "@/lib/api_structure";
import { useDialogA11y } from "@/hooks/useDialogA11y";

interface MemberDeleteModalProps {
  member: Membre;
  structureId: string;
  onClose: () => void;
  onDeleted: () => void;
}

export function MemberDeleteModal({
  member,
  structureId,
  onClose,
  onDeleted,
}: MemberDeleteModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const { dialogProps, titleId } = useDialogA11y({ isOpen: true, onClose, closeOnEscape: !deleting });

  const handleDelete = async () => {
    setDeleting(true);
    setError("");
    try {
      await deleteMembre(structureId, member.id);
      onDeleted();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de la suppression.");
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-texte/50" onClick={onClose} aria-hidden="true" />
      <div {...dialogProps} className="relative w-full max-w-sm bg-surface border border-bordure rounded-3xl p-8 animate-slide-up">
        <div className="flex flex-col items-center text-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-danger-soft flex items-center justify-center">
            <Trash2 className="w-8 h-8 text-danger" />
          </div>
          
          <div className="space-y-2">
            <h3 id={titleId} className="text-xl font-bold text-texte">Supprimer le membre ?</h3>
            <p className="text-sm text-texte-discret">
              Êtes-vous sûr de vouloir supprimer <span className="text-texte font-semibold">{member.prenom} {member.nom}</span> ?
              <br /><br />
              Toutes ses données, consultations et accès seront définitivement supprimés.
            </p>
          </div>

          {error && (
            <p className="text-sm text-danger bg-danger-soft px-4 py-2 rounded-lg w-full">{error}</p>
          )}

          <div className="flex gap-3 w-full pt-2">
            <button
              onClick={onClose}
              disabled={deleting}
              className="flex-1 px-4 py-3 rounded-xl text-sm font-medium text-texte-discret border border-bordure hover:bg-surface-alt transition-all disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex-[2] flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-on-action bg-danger-fond hover:bg-danger-fond-hover transition-all"
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              {deleting ? "Suppression..." : "Supprimer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
