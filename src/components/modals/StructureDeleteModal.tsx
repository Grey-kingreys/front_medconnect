import { useState } from "react";
import { Trash2, Loader2, AlertTriangle } from "lucide-react";
import { deleteStructure, Structure, ApiError } from "@/lib/api_admin";
import { useDialogA11y } from "@/hooks/useDialogA11y";

interface StructureDeleteModalProps {
  structure: Structure;
  onClose: () => void;
  onDeleted: () => void;
}

export function StructureDeleteModal({
  structure,
  onClose,
  onDeleted,
}: StructureDeleteModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [confirmName, setConfirmName] = useState("");
  const { dialogProps, titleId } = useDialogA11y({ isOpen: true, onClose, closeOnEscape: !deleting });

  const handleDelete = async () => {
    if (confirmName !== structure.nom) return;
    
    setDeleting(true);
    setError("");
    try {
      await deleteStructure(structure.id);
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
      <div {...dialogProps} className="relative w-full max-w-md bg-surface border border-bordure rounded-3xl p-8 animate-slide-up">
        <div className="flex flex-col items-center text-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-danger-soft flex items-center justify-center">
            <Trash2 className="w-8 h-8 text-danger" />
          </div>
          
          <div className="space-y-2">
            <h3 id={titleId} className="text-xl font-bold text-texte">Supprimer la structure ?</h3>
            <p className="text-sm text-texte-discret">
              Cette action est <span className="text-danger font-bold uppercase tracking-tighter">irréversible</span>. 
              Tous les membres, médecins et données associés à <span className="text-texte font-semibold">{structure.nom}</span> seront définitivement supprimés.
            </p>
          </div>

          <div className="w-full p-4 bg-attention-soft border border-attention/30 rounded-2xl flex gap-3 text-left">
            <AlertTriangle className="w-5 h-5 text-attention-texte flex-shrink-0" />
            <p className="text-xs text-attention-texte leading-relaxed">
              Pour confirmer, veuillez saisir le nom exact de la structure ci-dessous.
            </p>
          </div>

          <div className="w-full space-y-2">
            <input
              type="text"
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={structure.nom}
              className="w-full px-4 py-3 bg-surface-alt border border-bordure rounded-xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-danger/30 text-center font-medium transition-all"
            />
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
              disabled={deleting || confirmName !== structure.nom}
              className="flex-[2] flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-on-action bg-danger-fond hover:bg-danger-fond-hover transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              {deleting ? "Suppression..." : "Confirmer la suppression"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
