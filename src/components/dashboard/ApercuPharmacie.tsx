"use client";

import { useEffect, useId, useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import {
  Package,
  XCircle,
  AlertTriangle,
  CalendarClock,
  Ban,
  Wallet,
  Users,
  ArrowRight,
  ShoppingCart,
  Receipt,
} from "lucide-react";
import { getMyStock } from "@/lib/api_pharmacie";
import { getMyStructure } from "@/lib/api_structure";
import { etatPosteAttendu, horsLigneSurPoste, useEtatPoste } from "@/lib/caisse/etat_poste";
import { sourcePharmacie } from "@/lib/caisse/source_pharmacie_active";
import { ApiError } from "@/lib/api_auth";
import { formaterGNF } from "@/lib/format_gnf";
import {
  calculerApercuStock,
  type ApercuStock,
  type RaisonSurveillance,
} from "@/lib/apercu_pharmacie";

export interface ApercuPharmacieProps {
  structureId: string | undefined;
  /** Le registre ouvre la page Stock à ce profil (D09). */
  peutVoirStock: boolean;
  /** Le registre ouvre la page Équipe à ce profil (D09). */
  peutVoirEquipe: boolean;
  /** Le registre ouvre Nouvelle vente à ce profil. */
  peutVendre?: boolean;
  /** Le registre ouvre Ventes du jour à ce profil. */
  peutVoirVentes?: boolean;
  /** reception:write ou inventaire:write : sans l'un des deux, l'import Excel n'est pas proposé. */
  peutImporter?: boolean;
  /** Titre de la section ; par défaut « Aperçu de votre pharmacie ». */
  titre?: string;
  /** Date de référence, pour les tests ; par défaut l'instant du calcul. */
  maintenant?: Date;
}

type EtatStock =
  | { statut: "chargement" }
  | { statut: "pret"; apercu: ApercuStock }
  | { statut: "erreur" }
  | { statut: "sansAcces" };
type EtatEquipe =
  | { statut: "chargement" }
  | { statut: "pret"; nombre: number }
  | { statut: "erreur" }
  | { statut: "masque" };

export const pluriel = (n: number, singulier: string, plurielTexte: string) => `${n} ${n > 1 ? plurielTexte : singulier}`;

const nombre = (n: number) => n.toLocaleString("fr-FR");

const ICONES_RAISON: Record<RaisonSurveillance, { icone: ComponentType<{ className?: string }>; couleur: string }> = {
  perime: { icone: Ban, couleur: "text-danger" },
  rupture: { icone: XCircle, couleur: "text-danger" },
  stockBas: { icone: AlertTriangle, couleur: "text-attention-texte" },
  expireBientot: { icone: CalendarClock, couleur: "text-attention-texte" },
};

const CLASSES_BLOC = "bg-surface border border-bordure rounded-2xl p-5";

export function Carte({
  libelle,
  icone,
  couleur,
  className,
  sousTexte,
  children,
}: {
  libelle: string;
  icone: ComponentType<{ className?: string }>;
  couleur: string;
  className?: string;
  sousTexte?: ReactNode;
  children: ReactNode;
}) {
  const Icone = icone;
  return (
    <div
      role="group"
      aria-label={libelle}
      className={`bg-surface border border-bordure rounded-2xl p-5 ${className ?? ""}`}
    >
      <div className={`inline-flex p-2 rounded-xl bg-surface-alt mb-3 ${couleur}`}>
        <Icone className="w-5 h-5" />
      </div>
      {children}
      <p className="text-xs text-texte-discret">{libelle}</p>
      {sousTexte && <p className="mt-1 text-xs text-texte-discret">{sousTexte}</p>}
    </div>
  );
}

export function Valeur({ children }: { children: ReactNode }) {
  return <p className="text-2xl font-bold text-texte mb-1">{children}</p>;
}

export function Chargement() {
  return (
    <div className="mb-1 h-8 flex items-center">
      <span aria-hidden="true" className="block h-6 w-12 rounded-md bg-surface-alt animate-pulse" />
      <span className="sr-only">Chargement</span>
    </div>
  );
}

const LIBELLES_STOCK = {
  disponibles: "Médicaments disponibles",
  ruptures: "En rupture de stock",
  stockBas: "Stock bas",
  expirent: "Expirent dans les 60 jours",
  perimes: "Périmés encore en stock",
  valeur: "Valeur indicative du stock",
} as const;

export default function ApercuPharmacie({
  structureId,
  peutVoirStock,
  peutVoirEquipe,
  peutVendre = false,
  peutVoirVentes = false,
  peutImporter = false,
  titre = "Aperçu de votre pharmacie",
  maintenant,
}: ApercuPharmacieProps) {
  const titreId = useId();
  const [etatStock, setEtatStock] = useState<EtatStock>({ statut: "chargement" });
  const [essaiStock, setEssaiStock] = useState(0);
  const [etatEquipe, setEtatEquipe] = useState<EtatEquipe>({ statut: "chargement" });
  const [essaiEquipe, setEssaiEquipe] = useState(0);
  const poste = useEtatPoste();
  const horsLigne = horsLigneSurPoste(poste);
  const etatAttendu = etatPosteAttendu(poste);

  useEffect(() => {
    // Poste desktop : rien ne se lit avant de savoir si le poste est en ligne ; hors ligne, le stock vient du poste.
    if (!peutVoirStock || !structureId || etatAttendu) return;
    let actif = true;
    const lecture = horsLigne
      ? sourcePharmacie().chargerStockInfo(structureId)
      : getMyStock(structureId).then((res) => res.data);
    lecture
      .then((info) => {
        if (actif) {
          setEtatStock({
            statut: "pret",
            apercu: calculerApercuStock(info.stocks ?? [], maintenant ?? new Date()),
          });
        }
      })
      .catch((err: unknown) => {
        if (!actif) return;
        setEtatStock(err instanceof ApiError && err.status === 403 ? { statut: "sansAcces" } : { statut: "erreur" });
      });
    return () => {
      actif = false;
    };
    // La date de référence ne sert qu'aux tests : elle ne doit pas relancer le chargement
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structureId, peutVoirStock, essaiStock, horsLigne, etatAttendu]);

  // L'équipe n'existe pas sur le poste : hors ligne, la carte est absente et rien n'est demandé.
  const equipeLue = peutVoirEquipe && !horsLigne;

  useEffect(() => {
    if (!equipeLue || etatAttendu) return;
    let actif = true;
    getMyStructure()
      .then((res) => {
        if (actif) setEtatEquipe({ statut: "pret", nombre: (res.data.membres ?? []).length });
      })
      .catch((err: unknown) => {
        if (!actif) return;
        setEtatEquipe(err instanceof ApiError && err.status === 403 ? { statut: "masque" } : { statut: "erreur" });
      });
    return () => {
      actif = false;
    };
  }, [equipeLue, essaiEquipe, etatAttendu]);

  const reessayerStock = () => {
    setEtatStock({ statut: "chargement" });
    setEssaiStock((n) => n + 1);
  };
  const reessayerEquipe = () => {
    setEtatEquipe({ statut: "chargement" });
    setEssaiEquipe((n) => n + 1);
  };

  const stock: EtatStock = !peutVoirStock ? { statut: "sansAcces" } : !structureId ? { statut: "erreur" } : etatStock;
  const equipeVisible = equipeLue && etatEquipe.statut !== "masque";

  const carteEquipe = equipeVisible ? (
    <Carte libelle="Membres de l'équipe" icone={Users} couleur="text-succes">
      {etatEquipe.statut === "chargement" && <Chargement />}
      {etatEquipe.statut === "pret" && <Valeur>{nombre(etatEquipe.nombre)}</Valeur>}
      {etatEquipe.statut === "erreur" && (
        <p className="text-sm font-medium text-texte-discret mb-1 h-8 flex items-center gap-2">
          Indisponible{" "}
          <button
            type="button"
            onClick={reessayerEquipe}
            aria-label="Réessayer de charger l'équipe"
            className="text-texte-action underline focus:outline-none focus-visible:ring-2 focus-visible:ring-action rounded"
          >
            Réessayer
          </button>
        </p>
      )}
    </Carte>
  ) : null;

  const entete = (
    <h2
      id={titreId}
      className="text-lg font-semibold text-texte"
    >
      {titre}
    </h2>
  );

  const occupe = stock.statut === "chargement" || (equipeLue && etatEquipe.statut === "chargement");

  let cartes: ReactNode = null;
  let suite: ReactNode = null;

  if (stock.statut === "chargement") {
    const modeles: Array<[string, ComponentType<{ className?: string }>, string, string?]> = [
      [LIBELLES_STOCK.disponibles, Package, "text-texte-action"],
      [LIBELLES_STOCK.ruptures, XCircle, "text-danger"],
      [LIBELLES_STOCK.stockBas, AlertTriangle, "text-attention-texte"],
      [LIBELLES_STOCK.expirent, CalendarClock, "text-attention-texte"],
      [LIBELLES_STOCK.perimes, Ban, "text-danger"],
      [LIBELLES_STOCK.valeur, Wallet, "text-succes", "sm:col-span-2"],
    ];
    cartes = (
      <>
        {modeles.map(([libelle, icone, couleur, className]) => (
          <Carte key={libelle} libelle={libelle} icone={icone} couleur={couleur} className={className}>
            <Chargement />
          </Carte>
        ))}
        {carteEquipe}
      </>
    );
    suite = (
      <div className={CLASSES_BLOC}>
        <p role="status" className="text-sm text-texte-discret">
          Chargement du stock...
        </p>
      </div>
    );
  } else if (stock.statut === "pret") {
    const a = stock.apercu;
    // Hors ligne, une valeur à 0 faute de prix sur le poste serait fausse : la carte est retirée.
    const valeurConnue = !(horsLigne && a.valeur === 0 && a.sansPrix > 0);
    if (a.total > 0) {
      cartes = (
        <>
          <Carte
            libelle={LIBELLES_STOCK.disponibles}
            icone={Package}
            couleur="text-texte-action"
            sousTexte={`sur ${pluriel(a.total, "médicament enregistré", "médicaments enregistrés")}`}
          >
            <Valeur>{nombre(a.disponibles)}</Valeur>
          </Carte>
          <Carte
            libelle={LIBELLES_STOCK.ruptures}
            icone={XCircle}
            couleur="text-danger"
            sousTexte="Quantité à zéro"
          >
            <Valeur>{nombre(a.ruptures)}</Valeur>
          </Carte>
          <Carte
            libelle={LIBELLES_STOCK.stockBas}
            icone={AlertTriangle}
            couleur="text-attention-texte"
            sousTexte="Moins de 10 boîtes"
          >
            <Valeur>{nombre(a.stockBas)}</Valeur>
          </Carte>
          <Carte
            libelle={LIBELLES_STOCK.expirent}
            icone={CalendarClock}
            couleur="text-attention-texte"
            sousTexte="Date de péremption proche"
          >
            <Valeur>{nombre(a.expirentBientot)}</Valeur>
          </Carte>
          <Carte
            libelle={LIBELLES_STOCK.perimes}
            icone={Ban}
            couleur="text-danger"
            sousTexte="À retirer de la vente"
          >
            <Valeur>{nombre(a.perimes)}</Valeur>
          </Carte>
          {valeurConnue && (
            <Carte
              libelle={LIBELLES_STOCK.valeur}
              icone={Wallet}
              couleur="text-succes"
              className="sm:col-span-2"
              sousTexte={
                a.sansPrix > 0
                  ? `Quantité × prix, hors médicaments périmés. ${pluriel(a.sansPrix, "médicament sans prix n'est pas compté", "médicaments sans prix ne sont pas comptés")}.`
                  : "Quantité × prix, hors médicaments périmés."
              }
            >
              <Valeur>{formaterGNF(a.valeur)}</Valeur>
            </Carte>
          )}
          {carteEquipe}
        </>
      );
      suite = (
        <div className={CLASSES_BLOC}>
          <div className="flex items-center justify-between gap-3 mb-3">
            <h3 className="text-base font-semibold text-texte">À surveiller</h3>
            <Link
              href="/dashboard/stock"
              className="inline-flex items-center gap-1 text-sm font-medium text-texte-action hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-action rounded"
            >
              Voir tout le stock <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
          {a.aSurveillerTotal === 0 ? (
            <p className="text-sm text-texte-discret">
              Rien à signaler : aucun médicament en rupture, en stock bas, périmé ou proche de la péremption.
            </p>
          ) : (
            <ul className="divide-y divide-bordure ">
              {a.aSurveiller.map((ligne) => {
                const { icone: Icone, couleur } = ICONES_RAISON[ligne.raison];
                return (
                  <li key={ligne.stockId} className="py-2 flex items-start gap-3">
                    <Icone className={`w-4 h-4 mt-0.5 shrink-0 ${couleur}`} aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-texte">{ligne.nom}</p>
                      <p className="text-sm text-texte-discret">{ligne.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {a.aSurveillerTotal > a.aSurveiller.length && (
            <p className="mt-2 text-sm text-texte-discret">
              {`Et ${pluriel(a.aSurveillerTotal - a.aSurveiller.length, "autre médicament", "autres médicaments")} à vérifier dans le stock.`}
            </p>
          )}
        </div>
      );
    } else {
      cartes = carteEquipe;
      suite = (
        <div className={CLASSES_BLOC}>
          <h3 className="text-base font-semibold text-texte">Votre stock est vide</h3>
          <p className="mt-1 text-sm text-texte-discret">
            {peutImporter
              ? "Ajoutez vos médicaments un par un ou importez votre fichier Excel pour suivre ici vos ruptures et vos dates de péremption."
              : "Ajoutez vos médicaments pour suivre ici vos ruptures et vos dates de péremption."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/dashboard/stock"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-action text-on-action hover:bg-action-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-action"
            >
              Ouvrir le stock
            </Link>
            {peutImporter && (
              <Link
                href="/dashboard/stock?importer=1"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-bordure text-texte hover:border-action focus:outline-none focus-visible:ring-2 focus-visible:ring-action"
              >
                Importer un fichier Excel
              </Link>
            )}
          </div>
        </div>
      );
    }
  } else if (stock.statut === "erreur") {
    cartes = carteEquipe;
    suite = (
      <div role="alert" className="flex flex-col sm:flex-row sm:items-center gap-3 text-sm text-texte">
        <p>Les chiffres du stock n&apos;ont pas pu être chargés. Vérifiez votre connexion puis réessayez.</p>
        <button
          type="button"
          onClick={reessayerStock}
          className="self-start sm:self-auto px-4 py-2 rounded-xl text-sm font-medium bg-action-soft text-texte-action transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-action"
        >
          Réessayer
        </button>
      </div>
    );
  } else {
    cartes = carteEquipe;
    suite = (
      <p className="text-sm text-texte-discret">
        Le stock de la pharmacie n&apos;est pas ouvert à votre profil. Les médicaments disponibles, les ruptures et les dates de péremption s&apos;afficheront ici dès que cet accès vous sera donné.
      </p>
    );
  }

  return (
    <section aria-labelledby={titreId} aria-busy={occupe} className="space-y-4">
      {entete}
      {(peutVendre || peutVoirVentes) && (
        <div className="flex flex-wrap gap-3">
          {peutVendre && (
            <Link
              href="/dashboard/vente"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-action text-on-action hover:bg-action-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-action"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              Nouvelle vente
            </Link>
          )}
          {peutVoirVentes && (
            <Link
              href="/dashboard/ventes"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-bordure text-texte hover:border-action focus:outline-none focus-visible:ring-2 focus-visible:ring-action"
            >
              <Receipt className="w-4 h-4" aria-hidden="true" />
              Ventes du jour
            </Link>
          )}
        </div>
      )}
      {cartes && <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">{cartes}</div>}
      {suite}
    </section>
  );
}
