"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Save, Search, Filter, MapPin, Navigation, Info, Hospital, Pill, Building2, Target } from "lucide-react";
import GlobePicker from "../GlobePicker";
import { Structure } from "@/lib/api_admin";
import { useDialogA11y } from "@/hooks/useDialogA11y";

interface MapModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "picker" | "viewer";
  initialLat?: number;
  initialLng?: number;
  onLocationSelect?: (lat: number, lng: number) => void;
  structures?: Structure[]; // For viewer mode
  hideCloseButton?: boolean;
}

export function MapModal({
  isOpen,
  onClose,
  mode,
  initialLat,
  initialLng,
  onLocationSelect,
  structures = [],
  hideCloseButton = false,
}: MapModalProps) {
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(
    initialLat && initialLng ? { lat: initialLat, lng: initialLng } : null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("ALL");
  const { dialogProps, titleId } = useDialogA11y({ isOpen, onClose });

  if (!isOpen) return null;

  const handleSave = () => {
    if (selectedCoords && onLocationSelect) {
      onLocationSelect(selectedCoords.lat, selectedCoords.lng);
      onClose();
    }
  };

  const filteredStructures = structures.filter(s => {
    const matchesSearch = s.nom.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          s.ville?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === "ALL" || s.type === filterType;
    return matchesSearch && matchesType;
  });

  // Rendu sous <body> : dans une autre fenêtre animée (transform), « fixed » resterait
  // coincé dans cette fenêtre au lieu d'occuper tout l'écran
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center animate-in fade-in duration-300">
      {/* Background with heavy blur */}
      <div className="absolute inset-0 bg-texte/50" onClick={onClose} aria-hidden="true" />

      <div
        {...dialogProps}
        className="relative w-full h-full md:h-screen md:w-screen bg-surface overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header - Adaptive based on mode */}
        <div className="absolute top-0 inset-x-0 z-10 p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface border-b border-bordure">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-action-soft flex items-center justify-center border border-action">
              <Navigation className="w-5 h-5 text-texte-action" />
            </div>
            <div>
              <h2 id={titleId} className="text-xl font-bold text-texte tracking-tight">
                {mode === "picker" ? "Définir la localisation" : "Explorer les structures"}
              </h2>
              <p className="text-xs text-texte-discret">
                {mode === "picker" ? "Cliquez sur le globe pour placer votre structure" : "Trouvez les établissements de santé à proximité"}
              </p>
            </div>
          </div>

          {mode === "viewer" && (
            <div className="flex flex-1 max-w-2xl gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret" />
                <input
                  type="text"
                  placeholder="Rechercher une structure..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-surface-alt border border-bordure rounded-xl text-texte placeholder:text-texte-discret focus:outline-none focus:border-action transition-all"
                />
              </div>
              <div className="relative">
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="pl-4 pr-10 py-2.5 bg-surface-alt border border-bordure rounded-xl text-texte appearance-none cursor-pointer focus:outline-none focus:border-action"
                >
                  <option value="ALL">Tous les types</option>
                  <option value="HOPITAL">Hôpitaux</option>
                  <option value="CLINIQUE">Cliniques</option>
                  <option value="PHARMACIE">Pharmacies</option>
                </select>
                <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-texte-discret pointer-events-none" />
              </div>
            </div>
          )}

          {!hideCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="absolute top-4 right-4 p-2.5 rounded-xl bg-surface-alt hover:bg-surface-alt text-texte-discret hover:text-texte transition-all border border-bordure"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* The Map/Globe */}
        <div className="flex-1 relative">
          <GlobePicker
            initialLat={initialLat}
            initialLng={initialLng}
            onLocationSelect={onLocationSelect ? (lat, lng) => setSelectedCoords({ lat, lng }) : undefined}
            structures={filteredStructures.map(s => ({
              id: s.id || s.nom,
              lat: s.latitude || 0,
              lng: s.longitude || 0,
              label: s.nom,
              type: s.type
            }))}
            className="w-full h-full rounded-none border-none"
          />
          
          {/* Legend/Info for Viewer mode */}
          {mode === "viewer" && (
            <div className="absolute left-6 bottom-6 space-y-2 pointer-events-none">
              <div className="p-3 bg-surface border border-bordure rounded-2xl flex flex-col gap-2 pointer-events-auto">
                <div className="flex items-center gap-3 text-xs text-texte-discret">
                  <div className="w-2 h-2 rounded-full bg-action" />
                  <span>Hôpitaux ({structures.filter(s => s.type === "HOPITAL").length})</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-texte-discret">
                  <div className="w-2 h-2 rounded-full bg-action" />
                  <span>Cliniques ({structures.filter(s => s.type === "CLINIQUE").length})</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-texte-discret">
                  <div className="w-2 h-2 rounded-full bg-succes" />
                  <span>Pharmacies ({structures.filter(s => s.type === "PHARMACIE").length})</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer for Picker mode */}
        {mode === "picker" && (
          <div className="absolute bottom-0 inset-x-0 p-6 bg-surface border-t border-bordure flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4 px-5 py-3 bg-surface border border-bordure rounded-2xl">
              <div className="p-2 bg-action-soft rounded-lg">
                <MapPin className="w-5 h-5 text-texte-action" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-texte-discret font-bold">Coordonnées sélectionnées</p>
                <p className="text-sm font-mono text-texte">
                  {selectedCoords 
                    ? `${selectedCoords.lat.toFixed(6)}, ${selectedCoords.lng.toFixed(6)}`
                    : "En attente de sélection..."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 md:px-8 py-4 rounded-2xl text-sm font-semibold text-texte-discret border border-bordure hover:bg-surface-alt transition-all"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!selectedCoords}
                className="flex-[2] md:px-10 py-4 group relative flex items-center justify-center gap-2 rounded-2xl text-sm font-bold text-on-action overflow-hidden disabled:opacity-50 transition-all"
              >
                <span className="absolute inset-0 bg-action group-hover:bg-action-hover transition-colors" />
                <span className="relative flex items-center gap-2">
                  <Save className="w-5 h-5" />
                  Enregistrer la position
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
