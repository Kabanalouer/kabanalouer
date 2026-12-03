"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { APIProvider, Map, AdvancedMarker, InfoWindow, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { PUBLIC_MAP_ID } from "@/lib/googleMaps";
import type { ListingForMap } from "./ChaletsMapLayout";
import { useTranslations, useLocale } from "next-intl";
import { localePath } from "@/lib/localePath";
import { buildListingPath } from "@/lib/listingUrl";
import { getRegionByDbValue } from "@/lib/regions";
import { formatDecimal } from "@/lib/formatNumber";
import { useListingRating } from "@/components/ListingRatings";
import { REGION_BOUNDS, SOUTHERN_QUEBEC_BOUNDS, type GeoBounds } from "@/lib/regionBounds";

// Note du chalet dans la bulle de la carte (rien si la fiche n'a pas de note)
function BubbleRating({ listingId, locale }: { listingId: string; locale: string }) {
  const rating = useListingRating(listingId);
  if (!rating) return null;
  return (
    <p className="mb-0.5 flex items-center gap-1 text-xs text-charcoal-800">
      <svg className="h-3 w-3 text-star" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.8 4.8 17.6l1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
      </svg>
      <span className="font-semibold">{formatDecimal(rating.value, locale)}</span>
      <span className="text-charcoal-500">({rating.count})</span>
    </p>
  );
}

const QUEBEC_CENTER = { lat: 46.8, lng: -72.0 };

export type MapBounds = { minLat: number; maxLat: number; minLng: number; maxLng: number };

// Recherche : ville et/ou région choisies, pour cadrer la carte.
export type MapDestination = { city?: string; region?: string };

// Jamais plus près que ce zoom au cadrage initial : même avec un seul chalet,
// on voit le village et ses environs, pas la rue.
const MAX_FIT_ZOOM = 12;

// ── Scale bar ─────────────────────────────────────────────────────────────────

function ScaleBar({ zoom, lat }: { zoom: number; lat: number }) {
  const metersPerPx = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
  const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
  const targetMeters = metersPerPx * 80;
  const nice = steps.find((s) => s >= targetMeters) ?? 100000;
  const barWidth = Math.round(nice / metersPerPx);
  const label = nice >= 1000 ? `${nice / 1000} km` : `${nice} m`;

  return (
    <div className="absolute bottom-6 right-4 z-10 flex flex-col items-end gap-1.5 pointer-events-none">
      <div
        className="flex flex-col items-end gap-1.5 px-3 py-2 rounded-xl"
        style={{ background: "rgba(0,0,0,0.60)" }}
      >
        <span className="text-sm font-semibold text-white leading-none tracking-wide">
          {label}
        </span>
        <div className="h-[3px] bg-white rounded-full w-full" />
      </div>
    </div>
  );
}

// Vignettes de la carte : une photo de fiche fait 300 à 650 Ko, et la carte en affiche des dizaines dans des
// ronds de 56 px (26 Mo au total pour 76 fiches, lenteur de départ constatée le 2026-10-23). Elles passent par
// l'optimiseur d'images du site (AVIF/WebP, quelques Ko), comme les cartes de la liste. Largeurs et qualité
// autorisées par next.config.ts (imageSizes, qualities) ; hors stockage du site, l'adresse reste telle quelle.
function thumb(url: string, width: 128 | 384): string {
  return url.includes(".supabase.co/storage/")
    ? `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75`
    : url;
}

// ── Inner component (must live inside <Map> to use useMap) ────────────────────

function MapContent({
  listings,
  hoveredId,
  onHoverChange,
  onPendingBoundsChange,
  onMapReady,
  onMapStateChange,
  destination,
}: {
  listings: ListingForMap[];
  hoveredId: string | null;
  onHoverChange: (id: string | null) => void;
  onPendingBoundsChange: (b: MapBounds) => void;
  onMapReady: (m: google.maps.Map) => void;
  onMapStateChange: (s: { zoom: number; lat: number }) => void;
  destination: MapDestination;
}) {
  const tMap = useTranslations("chaletsMap");
  const locale = useLocale();
  const map = useMap();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const isFirstIdle = useRef(true);
  // Déplacement fait par le code (cadrage initial) : ne doit pas afficher
  // « Rechercher dans cette zone ».
  const programmaticMove = useRef(false);
  const hasFitted = useRef(false);
  const geocodingLib = useMapsLibrary("geocoding");

  useEffect(() => {
    if (map) onMapReady(map);
  }, [map, onMapReady]);

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener("idle", () => {
      onMapStateChange({ zoom: map.getZoom() ?? 9, lat: map.getCenter()?.lat() ?? 46.8 });
      if (isFirstIdle.current) { isFirstIdle.current = false; return; }
      if (programmaticMove.current) { programmaticMove.current = false; return; }
      const bounds = map.getBounds();
      if (!bounds) return;
      const ne = bounds.getNorthEast();
      const sw = bounds.getSouthWest();
      onPendingBoundsChange({ minLat: sw.lat(), maxLat: ne.lat(), minLng: sw.lng(), maxLng: ne.lng() });
    });
    return () => window.google.maps.event.removeListener(listener);
  }, [map, onPendingBoundsChange, onMapStateChange]);

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener("click", () => setSelectedId(null));
    return () => window.google.maps.event.removeListener(listener);
  }, [map]);

  // Cadrage initial, une seule fois par recherche : les chalets trouvés s'il y
  // en a ; sinon la ville (géocodage Google), la région, ou le sud du Québec.
  useEffect(() => {
    if (!map || hasFitted.current) return;
    const points = listings.filter((l) => l.lat != null && l.lng != null);
    const fit = (b: google.maps.LatLngBounds | GeoBounds) => {
      programmaticMove.current = true;
      map.fitBounds(b, 48);
      window.google.maps.event.addListenerOnce(map, "idle", () => {
        if ((map.getZoom() ?? 0) > MAX_FIT_ZOOM) {
          programmaticMove.current = true;
          map.setZoom(MAX_FIT_ZOOM);
        }
      });
    };
    const regionFallback = () => fit((destination.region && REGION_BOUNDS[destination.region]) || SOUTHERN_QUEBEC_BOUNDS);

    if (points.length > 0) {
      hasFitted.current = true;
      if (points.length === 1) {
        programmaticMove.current = true;
        map.setCenter({ lat: points[0].lat!, lng: points[0].lng! });
        map.setZoom(MAX_FIT_ZOOM);
        return;
      }
      const b = new window.google.maps.LatLngBounds();
      points.forEach((p) => b.extend({ lat: p.lat!, lng: p.lng! }));
      fit(b);
      return;
    }
    if (destination.city) {
      if (!geocodingLib) return; // attend le chargement de la bibliothèque
      hasFitted.current = true;
      new geocodingLib.Geocoder()
        .geocode({ address: `${destination.city}, Québec, Canada`, componentRestrictions: { country: "CA" } })
        .then(({ results }) => {
          const vp = results[0]?.geometry?.viewport;
          if (vp) fit(vp);
          else regionFallback();
        })
        .catch(() => regionFallback());
      return;
    }
    hasFitted.current = true;
    regionFallback();
  }, [map, listings, destination.city, destination.region, geocodingLib]);

  // Chalets d'un même site (même position et même nom de site) : un seul repère, la liste s'ouvre au clic.
  // Un chalet seul garde son propre repère, identifié par son id.
  const groups = useMemo(() => {
    // Objet simple : `Map` est ici le composant Google Maps (importé plus haut)
    const byKey: Record<string, ListingForMap[]> = {};
    for (const l of listings) {
      if (l.lat == null || l.lng == null) continue;
      const key = `${l.lat.toFixed(5)},${l.lng.toFixed(5)}|${l.siteName ?? ""}`;
      (byKey[key] ??= []).push(l);
    }
    return Object.entries(byKey).map(([key, members]) => ({ key: members.length > 1 ? key : members[0].id, members }));
  }, [listings]);
  const selectedGroup = selectedId ? groups.find((g) => g.key === selectedId) ?? null : null;
  const selected = selectedGroup && selectedGroup.members.length === 1 ? selectedGroup.members[0] : null;
  const selectedRegion = selected
    ? (locale === "en" ? getRegionByDbValue(selected.region)?.nameEn ?? selected.region : selected.region)
    : "";
  const hrefFor = (l: ListingForMap) =>
    buildListingPath(
      { region: l.region, city: l.city ?? null, listing_number: l.listing_number ?? null, custom_slug: l.custom_slug ?? null },
      locale === "en" ? "en" : "fr"
    ) ?? localePath(`/chalets/${l.id}`, locale);
  const priceLabel = (l: ListingForMap) => (l.priceOnRequest ? tMap("priceOnRequest") : tMap("priceFrom", { price: l.price }));

  return (
    <>
      {groups.map(({ key, members }) => {
        const first = members[0];
        const isActive = key === selectedId || members.some((m) => m.id === hoveredId);
        return (
          <AdvancedMarker
            key={key}
            position={{ lat: first.lat!, lng: first.lng! }}
            onClick={() => setSelectedId((prev) => (prev === key ? null : key))}
            zIndex={isActive ? 20 : 1}
          >
            <div className="relative">
              {/* Vignette photo ronde : bordure blanche, anneau olive à l'état actif */}
              <div
                onMouseEnter={() => onHoverChange(first.id)}
                onMouseLeave={() => onHoverChange(null)}
                className={`w-14 h-14 rounded-full overflow-hidden border-[3px] border-white bg-white cursor-pointer transition-[transform,box-shadow] duration-[140ms] ease-out ${
                  isActive ? "scale-110" : ""
                }`}
                style={{
                  boxShadow: isActive
                    ? "0 0 0 2px var(--moss-500), 0 6px 16px rgba(35,30,22,.3)"
                    : "0 2px 8px rgba(35,30,22,.22)",
                }}
              >
                {first.photos[0] ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={thumb(first.photos[0], 128)} alt="" className="w-full h-full object-cover" width={56} height={56} loading="lazy" draggable={false} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-charcoal-50">
                    <svg className="w-5 h-5 text-charcoal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
                    </svg>
                  </div>
                )}
              </div>
              {members.length > 1 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[24px] h-6 px-1.5 rounded-full bg-action border-2 border-white text-white text-xs font-bold flex items-center justify-center pointer-events-none"
                  aria-label={tMap("groupCount", { count: members.length })}
                >
                  {members.length > 99 ? "99+" : members.length}
                </span>
              )}
            </div>
          </AdvancedMarker>
        );
      })}

      {selected && selected.lat != null && selected.lng != null && (
        <InfoWindow
          position={{ lat: selected.lat, lng: selected.lng }}
          pixelOffset={[0, -58]} // au-dessus de la vignette
          onCloseClick={() => setSelectedId(null)}
        >
          <div className="w-52 font-sans text-left">
            {selected.photos[0] && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={thumb(selected.photos[0], 384)}
                alt={selected.title}
                className="w-full h-28 object-cover rounded-lg mb-2"
                style={{ display: "block" }}
              />
            )}
            <p className="font-semibold text-charcoal-900 text-sm leading-snug mb-0.5 line-clamp-2">{selected.title}</p>
            <BubbleRating listingId={selected.id} locale={locale} />
            <p className="text-xs text-charcoal-500 mb-2">
              {selected.city ? `${selected.city}, ${selectedRegion}` : selectedRegion}
            </p>
            <p className="text-sm font-bold text-charcoal-900 mb-3">{priceLabel(selected)}</p>
            <a
              href={hrefFor(selected)}
              className="block text-center text-xs bg-action text-white font-semibold py-2 rounded-lg hover:opacity-90 transition-opacity"
            >
              {tMap("viewCabin")}
            </a>
          </div>
        </InfoWindow>
      )}

      {selectedGroup && selectedGroup.members.length > 1 && (
        <InfoWindow
          position={{ lat: selectedGroup.members[0].lat!, lng: selectedGroup.members[0].lng! }}
          pixelOffset={[0, -58]}
          onCloseClick={() => setSelectedId(null)}
        >
          <div className="w-64 font-sans text-left">
            <p className="font-semibold text-charcoal-900 text-sm leading-snug mb-0.5">
              {selectedGroup.members[0].siteName
                ?? (selectedGroup.members[0].city
                  ? tMap("groupAt", { count: selectedGroup.members.length, city: selectedGroup.members[0].city! })
                  : tMap("groupList"))}
            </p>
            <p className="text-xs text-charcoal-500 mb-2">{tMap("groupCount", { count: selectedGroup.members.length })}</p>
            <ul className="max-h-60 overflow-y-auto overscroll-contain space-y-0.5 pr-1">
              {selectedGroup.members.map((m) => (
                <li key={m.id}>
                  <a href={hrefFor(m)} className="flex items-center gap-2.5 rounded-lg p-1 hover:bg-charcoal-50 transition-colors">
                    {m.photos[0] ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={thumb(m.photos[0], 128)} alt="" className="w-12 h-12 rounded-md object-cover shrink-0" width={48} height={48} loading="lazy" draggable={false} />
                    ) : (
                      <span className="w-12 h-12 rounded-md bg-charcoal-50 shrink-0" />
                    )}
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-charcoal-900 leading-snug line-clamp-2">{m.title}</span>
                      <span className="block text-xs text-charcoal-500">{priceLabel(m)}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

// ── Button style ──────────────────────────────────────────────────────────────

const btnCls = "w-9 h-9 bg-white rounded-lg border border-[#e0e0e0] shadow-sm flex items-center justify-center hover:bg-charcoal-50 transition-colors";

// ── Public component ──────────────────────────────────────────────────────────

export default function ChaletsMap({
  listings,
  hoveredId,
  onHoverChange,
  onBoundsChange,
  isExpanded,
  onToggleExpand,
  destination = {},
}: {
  listings: ListingForMap[];
  hoveredId: string | null;
  onHoverChange: (id: string | null) => void;
  onBoundsChange: (b: MapBounds) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  destination?: MapDestination;
}) {
  const tMap = useTranslations("chaletsMap");
  const isEn = useLocale() === "en";
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
  const [mapState, setMapState] = useState({ zoom: 9, lat: 46.8 });
  const mapRef = useRef<google.maps.Map | null>(null);

  const handleMapReady = useCallback((m: google.maps.Map) => { mapRef.current = m; }, []);
  const handleMapStateChange = useCallback((s: { zoom: number; lat: number }) => setMapState(s), []);
  // Comme Airbnb : la liste suit la carte. Chaque déplacement ou zoom de l'utilisateur (jamais le cadrage
  // initial fait par le code) relance la recherche dans la zone visible, après une courte pause pour
  // regrouper les clics rapides sur + et −.
  const boundsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handlePendingBoundsChange = useCallback((b: MapBounds) => {
    if (boundsTimer.current) clearTimeout(boundsTimer.current);
    boundsTimer.current = setTimeout(() => onBoundsChange(b), 350);
  }, [onBoundsChange]);
  useEffect(() => () => { if (boundsTimer.current) clearTimeout(boundsTimer.current); }, []);

  const zoomIn = () => { const m = mapRef.current; if (m) m.setZoom((m.getZoom() ?? 9) + 1); };
  const zoomOut = () => { const m = mapRef.current; if (m) m.setZoom((m.getZoom() ?? 9) - 1); };

  const withCoords = listings.filter((l) => l.lat != null && l.lng != null);
  const center = withCoords.length > 0
    ? { lat: withCoords.reduce((s, l) => s + l.lat!, 0) / withCoords.length, lng: withCoords.reduce((s, l) => s + l.lng!, 0) / withCoords.length }
    : QUEBEC_CENTER;

  if (!apiKey) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-charcoal-50">
        <p className="text-charcoal-400 text-sm">{isEn ? "Map unavailable" : "Carte non disponible"}</p>
      </div>
    );
  }

  return (
    // Langue de l'interface Google (infobulles, mentions) = langue de la page.
    <APIProvider apiKey={apiKey} language={isEn ? "en" : "fr"} region="CA">
      <div className="relative w-full h-full">
        <Map
          defaultCenter={center}
          defaultZoom={withCoords.length > 0 ? 9 : 7}
          mapId={PUBLIC_MAP_ID}
          clickableIcons={false}
          disableDefaultUI
          gestureHandling="greedy"
          style={{ width: "100%", height: "100%" }}
        >
          <MapContent
            listings={listings}
            hoveredId={hoveredId}
            onHoverChange={onHoverChange}
            onPendingBoundsChange={handlePendingBoundsChange}
            onMapReady={handleMapReady}
            onMapStateChange={handleMapStateChange}
            destination={destination}
          />
        </Map>

        {/* Controls: ↗/✕ · + · − stacked at top-right */}
        <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
          <button
            onClick={onToggleExpand}
            className={btnCls}
            aria-label={isExpanded ? tMap("collapseMap") : tMap("expandMap")}
          >
            {isExpanded ? (
              <svg className="w-4 h-4 text-charcoal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9V4.5M15 9h4.5M15 9l5.25-5.25M15 15v4.5M15 15h4.5M15 15l5.25 5.25" />
              </svg>
            ) : (
              <svg className="w-4 h-4 text-charcoal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
              </svg>
            )}
          </button>
          <button onClick={zoomIn} className={btnCls} aria-label={tMap("zoomIn")}>
            <svg className="w-4 h-4 text-charcoal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </button>
          <button onClick={zoomOut} className={btnCls} aria-label={tMap("zoomOut")}>
            <svg className="w-4 h-4 text-charcoal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
            </svg>
          </button>
        </div>

        {/* Scale bar — bottom right, above attribution */}
        <ScaleBar zoom={mapState.zoom} lat={mapState.lat} />
      </div>
    </APIProvider>
  );
}
