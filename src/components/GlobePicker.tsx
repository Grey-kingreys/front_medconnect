"use client";

import React, { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { MapPin, Target, ZoomIn, ZoomOut, Layers, Crosshair } from "lucide-react";
import {
  libelleDistancePrecision,
  localiserPrecisement,
  PRECISION_MAX_FIABLE_M,
  REGLAGES_PRECIS,
} from "@/lib/geolocalisation";

interface GlobePickerProps {
  initialLat?: number;
  initialLng?: number;
  onLocationSelect?: (lat: number, lng: number) => void;
  onStructureClick?: (id: string) => void;
  className?: string;
  structures?: { id: string; lat: number; lng: number; label: string; type: string }[];
}

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

/** Valeur d'un jeton de couleur de la charte, pour les API Mapbox qui exigent une chaîne de couleur. */
function couleurJeton(nom: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
}

export default function GlobePicker({
  initialLat,
  initialLng,
  onLocationSelect,
  onStructureClick,
  structures,
  className = "",
}: GlobePickerProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const marker = useRef<mapboxgl.Marker | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialLat && initialLng ? { lat: initialLat, lng: initialLng } : null
  );

  const [isSatellite, setIsSatellite] = useState(false);
  const isInitialMount = useRef(true);
  // Recherche « Me localiser » en cours, et phrase sur sa précision ou son échec
  const [localisationEnCours, setLocalisationEnCours] = useState(false);
  const [infoLocalisation, setInfoLocalisation] = useState<{ texte: string; alerte: boolean } | null>(null);
  // Dernier rappel reçu : la carte est créée une seule fois, ses écouteurs lisent ce ref
  const onLocationSelectRef = useRef(onLocationSelect);
  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect;
  });

  /** Pose ou déplace le marqueur ; déplaçable au doigt quand l'utilisateur choisit une position. */
  const placerMarqueur = (lng: number, lat: number) => {
    if (!map.current) return;
    if (marker.current) {
      marker.current.setLngLat([lng, lat]);
      return;
    }
    marker.current = new mapboxgl.Marker({ color: couleurJeton("--mc-action"), draggable: !!onLocationSelectRef.current })
      .setLngLat([lng, lat])
      .addTo(map.current);
    marker.current.on("dragend", () => {
      const p = marker.current?.getLngLat();
      if (!p) return;
      setCoords({ lat: p.lat, lng: p.lng });
      setInfoLocalisation(null);
      onLocationSelectRef.current?.(p.lat, p.lng);
    });
  };

  useEffect(() => {
    if (!mapContainer.current || !MAPBOX_TOKEN) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    const startLng = initialLng || -12.4848; 
    const startLat = initialLat || 9.9456;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/navigation-night-v1",
      center: [startLng, startLat],
      zoom: initialLat ? 12 : 2,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      projection: { name: "globe" } as any,
    });

    map.current.on("style.load", () => {
      if (!map.current) return;
      
      const style = map.current.getStyle();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const isNight = style && (style.name?.toLowerCase().includes("night") || (style as any).id?.toLowerCase().includes("night"));

      // Use a more reliable GeoJSON source for continents
      if (!map.current.getSource('continents')) {
        map.current.addSource('continents', {
          type: 'geojson',
          data: 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson'
        });

        // Find a safe layer to insert before (usually before labels)
        const layers = map.current.getStyle().layers;
        let firstLabelLayerId;
        if (layers) {
          for (const layer of layers) {
            if (layer.type === 'symbol' || layer.id.includes('label')) {
              firstLabelLayerId = layer.id;
              break;
            }
          }
        }

        map.current.addLayer({
          'id': 'continent-fill',
          'type': 'fill',
          'source': 'continents',
          'paint': {
            'fill-color': [
              'match',
              ['get', 'CONTINENT'],
              'Antarctica', couleurJeton('--mc-surface-alt'),
              couleurJeton('--mc-action')
            ],
            'fill-opacity': isNight ? 0.25 : 0.2
          }
        }, firstLabelLayerId);

        map.current.addLayer({
          'id': 'continent-outline',
          'type': 'line',
          'source': 'continents',
          'paint': {
            'line-color': isNight ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
            'line-width': 0.8
          }
        }, firstLabelLayerId);
      }
      
      if (style && !style.name?.toLowerCase().includes("satellite")) {
        map.current.setFog({
          color: isNight ? "rgb(15, 23, 42)" : "rgb(186, 210, 247)", 
          "high-color": isNight ? "rgb(30, 41, 59)" : "rgb(36, 92, 223)",
          "horizon-blend": 0.02,
          "space-color": isNight ? "rgb(2, 6, 23)" : "rgb(255, 255, 255)",
          "star-intensity": isNight ? 0.6 : 0,
        });
      }
    });

    if (initialLat && initialLng) placerMarqueur(initialLng, initialLat);

    map.current.on("click", (e) => {
      if (!onLocationSelectRef.current) return;
      const { lng, lat } = e.lngLat;
      placerMarqueur(lng, lat);
      setCoords({ lat, lng });
      setInfoLocalisation(null);
      onLocationSelectRef.current(lat, lng);
    });

    return () => {
      map.current?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only once

  // Handle style toggle without re-init
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (!map.current) return;
    
    const setMapStyle = () => {
      map.current?.setStyle(isSatellite ? "mapbox://styles/mapbox/satellite-v9" : "mapbox://styles/mapbox/navigation-night-v1");
    };

    if (!map.current.isStyleLoaded()) {
      map.current.once("style.load", setMapStyle);
    } else {
      setMapStyle();
    }
  }, [isSatellite]);

  // Handle structures markers updates
  useEffect(() => {
    if (!map.current) return;

    // Clear existing markers
    markers.current.forEach(m => m.remove());
    markers.current = [];

    if (structures) {
      structures.forEach(s => {
        const el = document.createElement('div');
        el.className = 'custom-marker group cursor-pointer';
        
        // Define colors and icons based on type
        const config = s.type === "HOPITAL" 
          ? { color: "var(--mc-action)", icon: `<path d="M19 14h-4v4h-4v-4H7v-4h4V6h4v4h4v4z"/><path d="M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14z"/>` }
          : s.type === "CLINIQUE" 
          ? { color: "var(--mc-attention)", icon: `<path d="M3 21h18v-2H3v2zm0-4h18v-2H3v2zm0-4h18v-2H3v2zm0-4h18V7H3v2zm0-4h18V3H3v2z"/>` } 
          : { color: "var(--mc-succes)", icon: `<path d="M10.5 20a1.5 1.5 0 0 0 3 0v-4.5H18a1.5 1.5 0 0 0 0-3h-4.5V8a1.5 1.5 0 0 0-3 0v4.5H6a1.5 1.5 0 0 0 0 3h4.5V20z"/>` };

        el.innerHTML = `
          <div class="relative flex flex-col items-center">
            <!-- Pin Body -->
            <div class="relative flex items-center justify-center w-10 h-10 transform transition-all duration-300 group-hover:scale-110 group-hover:-translate-y-1">
              <svg viewBox="0 0 24 24" class="w-full h-full" style="fill: ${config.color}">
                <path d="M12 0C7.58 0 4 3.58 4 8c0 5.25 7 13 8 16 1-3 8-10.75 8-16 0-4.42-3.58-8-8-8z"/>
              </svg>
              <div class="absolute inset-0 flex items-center justify-center pb-1">
                <svg viewBox="0 0 24 24" class="w-4 h-4 text-on-action fill-current">
                  ${config.icon}
                </svg>
              </div>
            </div>
            
            <!-- Label -->
            <div class="absolute top-10 mt-1 px-3 py-1.5 bg-surface rounded-xl border border-bordure shadow-sm opacity-0 group-hover:opacity-100 transition-all scale-95 group-hover:scale-100 whitespace-nowrap z-10 pointer-events-none">
              <p class="text-[11px] font-bold text-texte mb-0.5">${s.label}</p>
              <p class="text-[9px] text-texte-discret font-medium uppercase tracking-wider">${s.type}</p>
            </div>
            
          </div>
        `;

        const m = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([s.lng, s.lat])
          .addTo(map.current!);

        el.addEventListener('click', (e) => {
          e.stopPropagation();
          if (onStructureClick) onStructureClick(s.id);
        });
        
        markers.current.push(m);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structures, isSatellite]);

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    map.current?.zoomIn();
  };
  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    map.current?.zoomOut();
  };
  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (coords) {
      map.current?.flyTo({ center: [coords.lng, coords.lat], zoom: 15 });
    }
  };

  const handleAutoLocation = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (localisationEnCours) return;
    setLocalisationEnCours(true);
    setInfoLocalisation({ texte: "Recherche de votre position…", alerte: false });
    let premiere = true;
    // Le point suit chaque mesure plus précise (wifi puis GPS), 10 s au plus
    const montrer = (latitude: number, longitude: number) => {
      if (!map.current) return;
      if (premiere) map.current.flyTo({ center: [longitude, latitude], zoom: 16 });
      else map.current.easeTo({ center: [longitude, latitude] });
      premiere = false;
      placerMarqueur(longitude, latitude);
    };
    localiserPrecisement(REGLAGES_PRECIS, (p) => {
      montrer(p.latitude, p.longitude);
      setInfoLocalisation({ texte: `Précision ${libelleDistancePrecision(p.precision)}, affinage…`, alerte: false });
    }).then((r) => {
      setLocalisationEnCours(false);
      if (!r.ok) {
        setInfoLocalisation({
          alerte: true,
          texte:
            r.cause === "refusee"
              ? "Localisation refusée : autorisez-la dans votre navigateur, ou cliquez sur la carte."
              : r.cause === "non_prise_en_charge"
                ? "Votre navigateur ne permet pas la localisation : cliquez sur la carte."
                : "Position introuvable : réessayez à l'extérieur, ou cliquez sur la carte.",
        });
        return;
      }
      const { latitude, longitude, precision } = r.position;
      montrer(latitude, longitude);
      setCoords({ lat: latitude, lng: longitude });
      onLocationSelectRef.current?.(latitude, longitude);
      const approximative = precision > PRECISION_MAX_FIABLE_M;
      setInfoLocalisation({
        alerte: approximative,
        texte: approximative
          ? `Position approximative (${libelleDistancePrecision(precision)}) : ${onLocationSelectRef.current ? "déplacez le point ou cliquez au bon endroit." : "activez le GPS pour plus de précision."}`
          : `Position précise à ${libelleDistancePrecision(precision)}`,
      });
    });
  };

  const toggleStyle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsSatellite(!isSatellite);
  };

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-surface-alt rounded-2xl border border-bordure text-center">
        <AlertCircle className="w-8 h-8 text-danger mb-2" />
        <p className="text-sm text-texte-discret">NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN manquant dans le .env</p>
      </div>
    );
  }

  return (
    <div className={`relative group rounded-2xl overflow-hidden border border-bordure bg-surface-alt ${className}`}>
      <div ref={mapContainer} className="w-full h-full min-h-[350px]" />
      
      {/* Controls */}
      <div className="absolute top-4 right-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={handleZoomIn}
          className="p-2 bg-surface border border-bordure rounded-lg text-texte-discret hover:text-texte-action transition-colors shadow-sm"
          title="Zoomer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          className="p-2 bg-surface border border-bordure rounded-lg text-texte-discret hover:text-texte-action transition-colors shadow-sm"
          title="Dézoomer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <div className="h-px bg-surface-alt my-1 mx-1" />
        <button
          type="button"
          onClick={toggleStyle}
          className={`p-2 border rounded-lg transition-all shadow-sm ${isSatellite ? "bg-action border-action text-on-action" : "bg-surface border-bordure text-texte-discret "}`}
          title="Mode Satellite"
        >
          <Layers className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleAutoLocation}
          className="p-2 bg-surface border border-bordure rounded-lg text-texte-discret hover:text-texte-action transition-colors shadow-sm"
          title="Me localiser"
          aria-label="Me localiser"
          aria-busy={localisationEnCours}
          disabled={localisationEnCours}
        >
          <Crosshair className={`w-4 h-4 ${localisationEnCours ? "animate-pulse text-texte-action" : ""}`} />
        </button>
        {coords && (
          <button
            type="button"
            onClick={handleReset}
            className="p-2 bg-surface border border-bordure rounded-lg text-texte-discret hover:text-texte-action transition-colors shadow-sm"
            title="Revenir au marqueur"
          >
            <Target className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Overlay info */}
      <div className="absolute bottom-4 left-4 right-4 flex flex-col items-start gap-2 pointer-events-none">
        {infoLocalisation && (
          <p
            role="status"
            className={`px-3 py-1.5 max-w-full rounded-xl border text-xs pointer-events-auto ${infoLocalisation.alerte ? "bg-attention-soft border-attention text-attention-texte " : "bg-surface border-bordure text-texte"}`}
          >
            {infoLocalisation.texte}
          </p>
        )}
        <div className="px-3 py-1.5 bg-surface border border-bordure rounded-full flex items-center gap-2 text-[10px] text-texte-discret pointer-events-auto">
          <MapPin className="w-3 h-3 text-texte-action" />
          {coords ? (
            <span>{coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</span>
          ) : (
            <span>Cliquez sur le globe pour choisir</span>
          )}
        </div>
      </div>
    </div>
  );
}

import { AlertCircle } from "lucide-react";
