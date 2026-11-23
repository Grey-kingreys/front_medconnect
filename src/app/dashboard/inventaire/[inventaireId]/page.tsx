"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { messageErreurPour } from "@/hooks/useToast";
import { ApiError } from "@/lib/api_auth";
import type { Inventaire, UniteMinimale } from "@/lib/api_pharmacie";
import { sourcePharmacie } from "@/lib/caisse/source_pharmacie_active";
import { LIBELLES_UNITE_MINIMALE } from "@/lib/caisse/regles/quantites";
import { afficherDatePeremption } from "@/lib/date_peremption";
import { ALERTE_INFO, BOUTON_PRIMAIRE, CARTE, FOCUS } from "@/components/pharmacie/classes";
import { ErreurAvecReessai } from "@/components/pharmacie/ErreurAvecReessai";
import { formaterDateHeure } from "../../ventes/affichage";
import { ui } from "@/theme/ui";

const MSG_ERREUR = "Impossible d'afficher cet inventaire. Vérifiez votre connexion puis réessayez.";

type Etat =
  | { statut: "chargement" }
  | { statut: "pret"; inventaire: Inventaire }
  | { statut: "introuvable" }
  | { statut: "erreur"; message: string };

const lienRetour = (
  <Link
    href="/dashboard/inventaire"
    className={`inline-flex items-center gap-2 rounded-mc-grand text-mc-normal font-medium text-primary-700 dark:text-primary-300 hover:underline ${FOCUS}`}
  >
    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
    Retour aux inventaires
  </Link>
);

/** Quantité en unités minimales, avec le nom de l'unité de la fiche (« 12 comprimés »). */
function enUnites(n: number, unite: UniteMinimale): string {
  const libelle = LIBELLES_UNITE_MINIMALE[unite];
  return `${n.toLocaleString("fr-FR")} ${Math.abs(n) > 1 ? libelle.pluriel : libelle.singulier}`;
}

function ecartLisible(ecart: number, unite: UniteMinimale): string {
  if (ecart === 0) return "Aucun écart";
  return `${ecart > 0 ? "+" : "-"}${enUnites(Math.abs(ecart), unite)}`;
}

export default function DetailInventairePage() {
  const { inventaireId } = useParams<{ inventaireId: string }>();
  const { user, loading } = useAuth();
  const structureId = user?.structureId;

  const [etat, setEtat] = useState<Etat>({ statut: "chargement" });
  const [essai, setEssai] = useState(0);
  // Unité minimale de chaque fiche, lue du stock quand il se charge (sinon « unité »).
  const [unites, setUnites] = useState<Record<string, UniteMinimale>>({});

  useEffect(() => {
    if (!structureId) return;
    let actif = true;
    sourcePharmacie()
      .lireInventaire(structureId, inventaireId)
      .then((res) => {
        if (actif) setEtat({ statut: "pret", inventaire: res.data });
      })
      .catch((err: unknown) => {
        if (!actif) return;
        if (err instanceof ApiError && err.status === 404) {
          setEtat({ statut: "introuvable" });
        } else {
          setEtat({ statut: "erreur", message: messageErreurPour(err, MSG_ERREUR) });
        }
      });
    return () => {
      actif = false;
    };
  }, [structureId, inventaireId, essai]);

  // Le stock ne sert qu'à nommer l'unité : un échec laisse « unité » par défaut.
  useEffect(() => {
    if (!structureId) return;
    let actif = true;
    sourcePharmacie()
      .chargerStock(structureId)
      .then((stocks) => {
        if (!actif) return;
        const lues: Record<string, UniteMinimale> = {};
        for (const s of stocks) if (s.uniteMinimale) lues[s.id] = s.uniteMinimale;
        setUnites(lues);
      })
      .catch(() => {});
    return () => {
      actif = false;
    };
  }, [structureId]);

  const reessayer = () => {
    setEtat({ statut: "chargement" });
    setEssai((n) => n + 1);
  };

  if (loading || user === null) {
    return (
      <div role="status" className="flex items-center gap-3 text-mc-normal text-slate-600 dark:text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
        Chargement...
      </div>
    );
  }

  if (!structureId) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        <div className={CARTE}>
          <p className={ui.texte.petit}>
            Votre compte n&apos;est rattaché à aucune pharmacie. Adressez-vous à l&apos;administrateur de votre pharmacie.
          </p>
          <Link href="/dashboard" className={`${BOUTON_PRIMAIRE} mt-4`}>
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  if (etat.statut === "chargement") {
    return (
      <div role="status" className="flex items-center gap-3 text-mc-normal text-slate-600 dark:text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
        Chargement de l&apos;inventaire...
      </div>
    );
  }

  if (etat.statut === "introuvable") {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        <div className={CARTE}>
          <p className={ui.texte.petit}>Cet inventaire est introuvable.</p>
          <Link href="/dashboard/inventaire" className={`${BOUTON_PRIMAIRE} mt-4`}>
            Retour aux inventaires
          </Link>
        </div>
      </div>
    );
  }

  if (etat.statut === "erreur") {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        <ErreurAvecReessai message={etat.message} onReessayer={reessayer} />
        {lienRetour}
      </div>
    );
  }

  const { inventaire } = etat;
  const nombreEcarts = inventaire.lignes.filter((l) => l.ecart !== 0 && !l.sousTolerance).length;

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div className="space-y-2">
        <h1 className={ui.titrePage}>Inventaire du {formaterDateHeure(inventaire.createdAt)}</h1>
        {inventaire.auteur && <p className={ui.texte.petit}>Fait par : {inventaire.auteur.nom}</p>}
        <p className={ui.texte.petit}>Commentaire : {inventaire.commentaire ?? "Aucun"}</p>
        <p className={ui.texte.petit}>
          {inventaire.lignes.length} {inventaire.lignes.length > 1 ? "lignes" : "ligne"}, {nombreEcarts}{" "}
          {nombreEcarts > 1 ? "écarts" : "écart"} à signaler
        </p>
        {lienRetour}
      </div>

      {inventaire.lignes.length === 0 ? (
        <div className={ALERTE_INFO}>
          <p>Cet inventaire ne contient aucune ligne.</p>
        </div>
      ) : (
        <div className={`${CARTE} overflow-x-auto`}>
          <table className={ui.tableau}>
            <caption className="sr-only">Lots comptés lors de cet inventaire</caption>
            <thead>
              <tr className={ui.enteteTableau}>
                <th scope="col" className={ui.celluleEntete}>Médicament</th>
                <th scope="col" className={ui.celluleEntete}>Lot</th>
                <th scope="col" className={ui.celluleEntete}>Péremption</th>
                <th scope="col" className={`${ui.celluleEntete} text-right`}>Théorique</th>
                <th scope="col" className={`${ui.celluleEntete} text-right`}>Compté</th>
                <th scope="col" className={`${ui.celluleEntete} text-right`}>Écart</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {inventaire.lignes.map((l) => {
                const unite = unites[l.stockId] ?? "UNITE";
                const couleur =
                  l.sousTolerance || l.ecart === 0
                    ? "text-slate-900 dark:text-white"
                    : l.ecart < 0
                      ? "text-rose-700 dark:text-rose-300"
                      : "text-amber-700 dark:text-amber-300";
                return (
                  <tr key={l.id} className="align-top border-b border-slate-100 dark:border-slate-800">
                    <td className={`${ui.cellule} py-3 font-semibold`}>{l.nom}</td>
                    <td className={`${ui.cellule} py-3`}>{l.numeroLot ?? "Sans numéro"}</td>
                    <td className={`${ui.cellule} py-3`}>
                      {l.dateExpiration ? afficherDatePeremption(l.dateExpiration) : "Sans date"}
                    </td>
                    <td className={`${ui.cellule} py-3 text-right tabular-nums`}>{enUnites(l.quantiteTheorique, unite)}</td>
                    <td className={`${ui.cellule} py-3 text-right tabular-nums`}>{enUnites(l.quantiteComptee, unite)}</td>
                    <td className={`${ui.cellule} py-3 text-right tabular-nums font-semibold ${couleur}`}>
                      {ecartLisible(l.ecart, unite)}
                      {l.sousTolerance && l.ecart !== 0 && (
                        <span className={`${ui.texte.petit} block font-normal`}>Dans la tolérance</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
