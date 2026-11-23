"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import type { PageInventaires } from "@/lib/api_pharmacie";
import { sourcePharmacie } from "@/lib/caisse/source_pharmacie_active";
import { ALERTE_INFO, BOUTON_PRIMAIRE, CARTE, FOCUS } from "@/components/pharmacie/classes";
import { ErreurAvecReessai } from "@/components/pharmacie/ErreurAvecReessai";
import { formaterDateHeure } from "../ventes/affichage";
import { ui } from "@/theme/ui";

const BOUTON_PAGE = ui.bouton.discret;
const MSG_ERREUR = "Les inventaires n'ont pas pu être chargés. Vérifiez votre connexion puis réessayez.";

type Etat =
  | { statut: "chargement" }
  | { statut: "pret"; page: PageInventaires }
  | { statut: "erreur" };

export default function InventairesPage() {
  const { user, loading } = useAuth();
  const structureId = user?.structureId;
  const [page, setPage] = useState(1);
  const [etat, setEtat] = useState<Etat>({ statut: "chargement" });
  const [essai, setEssai] = useState(0);

  useEffect(() => {
    if (!structureId) return;
    let actif = true;
    sourcePharmacie()
      .listerInventaires(structureId, page)
      .then((res) => {
        if (actif) setEtat({ statut: "pret", page: res.data });
      })
      .catch(() => {
        if (actif) setEtat({ statut: "erreur" });
      });
    return () => {
      actif = false;
    };
  }, [structureId, page, essai]);

  const recharger = () => {
    setEtat({ statut: "chargement" });
    setEssai((n) => n + 1);
  };

  const changerPage = (nouvelle: number) => {
    setPage(nouvelle);
    setEtat({ statut: "chargement" });
  };

  if (loading || user === null) {
    return (
      <div role="status" className="flex items-center gap-3 text-mc-normal text-slate-600 dark:text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
        Chargement...
      </div>
    );
  }

  const enTete = (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className={ui.titrePage}>Inventaires</h1>
        <p className={`${ui.texte.petit} mt-1`}>
          Retrouvez les comptages de votre stock déjà enregistrés et leurs écarts.
        </p>
      </div>
      {structureId && (
        <Link href="/dashboard/inventaire/nouveau" className={BOUTON_PRIMAIRE}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          Nouvel inventaire
        </Link>
      )}
    </div>
  );

  if (!structureId) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        {enTete}
        <div className={CARTE}>
          <p className="text-mc-normal text-slate-700 dark:text-slate-300">
            Votre compte n&apos;est rattaché à aucune pharmacie. Adressez-vous à l&apos;administrateur de votre pharmacie.
          </p>
          <Link href="/dashboard" className={`${BOUTON_PRIMAIRE} mt-4`}>
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  let corps;
  if (etat.statut === "chargement") {
    corps = (
      <div role="status" className="flex items-center gap-3 text-mc-normal text-slate-600 dark:text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
        Chargement des inventaires...
      </div>
    );
  } else if (etat.statut === "erreur") {
    corps = <ErreurAvecReessai message={MSG_ERREUR} onReessayer={recharger} />;
  } else {
    const { inventaires, parPage, total } = etat.page;
    const totalPages = Math.max(1, Math.ceil(total / (parPage > 0 ? parPage : 20)));
    corps =
      inventaires.length === 0 ? (
        <div className={ALERTE_INFO}>
          <p>Aucun inventaire enregistré. Comptez votre stock avec « Nouvel inventaire ».</p>
        </div>
      ) : (
        <>
          <div className={`${CARTE} overflow-x-auto`}>
            <table className={ui.tableau}>
              <caption className="sr-only">Inventaires réalisés, du plus récent au plus ancien</caption>
              <thead>
                <tr className={ui.enteteTableau}>
                  <th scope="col" className={ui.celluleEntete}>Fait le</th>
                  <th scope="col" className={ui.celluleEntete}>Auteur</th>
                  <th scope="col" className={`${ui.celluleEntete} text-right`}>Lignes</th>
                  <th scope="col" className={`${ui.celluleEntete} text-right`}>Écarts</th>
                  <th scope="col" className={ui.celluleEntete}>Commentaire</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {inventaires.map((i) => {
                  const lien = `/dashboard/inventaire/${encodeURIComponent(i.id)}`;
                  const classeLien = `block px-3 py-3 text-mc-normal text-slate-900 dark:text-white hover:underline ${FOCUS}`;
                  return (
                    <tr key={i.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td>
                        <Link href={lien} className={`${classeLien} font-semibold`}>
                          {formaterDateHeure(i.createdAt)}
                        </Link>
                      </td>
                      <td>
                        <Link href={lien} className={classeLien} tabIndex={-1}>
                          {i.auteur.nom}
                        </Link>
                      </td>
                      <td className="text-right">
                        <Link href={lien} className={`${classeLien} text-right tabular-nums`} tabIndex={-1}>
                          {i.nombreLignes}
                        </Link>
                      </td>
                      <td className="text-right">
                        <Link href={lien} className={`${classeLien} text-right tabular-nums`} tabIndex={-1}>
                          {i.nombreEcarts === 0 ? "Aucun" : i.nombreEcarts}
                        </Link>
                      </td>
                      <td>
                        <Link href={lien} className={classeLien} tabIndex={-1}>
                          {i.commentaire ?? "Aucun"}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => changerPage(page - 1)} disabled={page <= 1} className={BOUTON_PAGE}>
                Précédente
              </button>
              <p className={ui.texte.petit}>
                Page {page} sur {totalPages}
              </p>
              <button
                type="button"
                onClick={() => changerPage(page + 1)}
                disabled={page >= totalPages}
                className={BOUTON_PAGE}
              >
                Suivante
              </button>
            </nav>
          )}
        </>
      );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {enTete}
      {corps}
    </div>
  );
}
