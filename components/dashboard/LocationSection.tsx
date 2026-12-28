"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMapsLibrary,
  useMap,
} from "@vis.gl/react-google-maps";
import { useTranslations, useLocale } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { officialMunicipalityFromPlaceName } from "@/lib/normalizeCityName";
import MunicipalityCombobox from "./MunicipalityCombobox";
import { getRegionByDbValue } from "@/lib/regions";

// Ville + région ne sont plus déduites d'un matching flou sur le texte brut
// renvoyé par Google Places (administrative_area_level_2) — la ville est
// choisie dans la liste officielle des municipalités du Québec
// (lib/municipalities.json, généré depuis le répertoire MAMH), qui porte
// déjà sa région correcte (une des 15 de lib/regions.ts) — voir
// getMunicipalityBySlug(). Sert à pré-remplir automatiquement le bon choix
// quand Google renvoie un nom de ville qui correspond exactement à une
// municipalité connue ; sinon (TNO, lieu non répertorié...) le proprio
// choisit manuellement, via MunicipalityCombobox ci-dessous ou son filet de
// sécurité "Je ne trouve pas ma localité".

interface LocationData {
  address: string;
  city: string;
  region: string;
  lat: number | null;
  lng: number | null;
}

// ── Inner component (must be inside APIProvider) ──────────────────────────────

function LocationForm({
  listingId,
  userId,
  initial,
  onRegionChange,
  onSaved,
}: {
  listingId: string;
  userId: string;
  initial: LocationData;
  onRegionChange: (region: string) => void;
  onSaved?: (hasPosition: boolean, city: string | null, region: string) => void;
}) {
  const t = useTranslations("listings.location");
  const tCommon = useTranslations("common");
  const isEn = useLocale() === "en";
  const supabase = createClient();
  const placesLib = useMapsLibrary("places");
  const inputRef = useRef<HTMLInputElement>(null);

  const [address, setAddress] = useState(initial.address);
  const [city, setCity] = useState(initial.city);
  const [region, setRegion] = useState(initial.region);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(
    initial.lat && initial.lng ? { lat: initial.lat, lng: initial.lng } : null
  );

  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Attach Places Autocomplete to input
  useEffect(() => {
    if (!placesLib || !inputRef.current) return;

    const autocomplete = new placesLib.Autocomplete(inputRef.current, {
      componentRestrictions: { country: "ca" },
      fields: ["address_components", "geometry", "formatted_address"],
    });

    const listener = autocomplete.addListener("place_changed", () => {
      const place = autocomplete.getPlace();
      if (!place.geometry?.location) return;

      const comps = place.address_components ?? [];
      const get = (type: string) =>
        comps.find((c) => c.types.includes(type))?.long_name ?? "";

      const detectedCityRaw =
        get("locality") || get("sublocality") || get("postal_town") || get("administrative_area_level_3");
      // Correspondance exacte uniquement (par slug) — fini le matching flou
      // sur le texte de Google : si aucune municipalité officielle ne
      // correspond, on n'invente rien, le proprio choisit manuellement dans
      // MunicipalityCombobox ci-dessous.
      // Google écrit « St-Raymond », la liste officielle « Saint-Raymond » : St/Ste sont étendus avant la comparaison.
      const matched = detectedCityRaw ? officialMunicipalityFromPlaceName(detectedCityRaw) : undefined;
      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();

      setAddress(place.formatted_address ?? "");
      if (matched) {
        setCity(matched.name);
        setRegion(matched.region);
        onRegionChange(matched.region);
      } else {
        setCity("");
        setRegion("");
        onRegionChange("");
      }
      setPosition({ lat, lng });
    });

    return () => {
      window.google?.maps.event.removeListener(listener);
    };
  }, [placesLib]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDragEnd = useCallback((e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      setPosition({ lat: e.latLng.lat(), lng: e.latLng.lng() });
    }
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveError("");
    // city vient toujours de MunicipalityCombobox (nom officiel exact,
    // lib/municipalities.json) — plus de texte libre à normaliser ici.
    const { error } = await supabase
      .from("listings")
      .update({
        address,
        city: city || null,
        region,
        latitude: position?.lat ?? null,
        longitude: position?.lng ?? null,
      })
      .eq("id", listingId)
      .eq("host_id", userId);
    setSaving(false);
    if (error) {
      setSaveError(t("saveError"));
    } else {
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2500);
      onSaved?.(!!(position), city || null, region);
    }
  };

  const inputCls =
    "w-full border border-[#ebebeb] rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition";

  return (
    <div className="space-y-5">
      {/* Address autocomplete */}
      <div>
        <label className="block text-sm font-medium text-charcoal-700 mb-1.5">
          {t("addressLabel")} <span className="text-moss-500 font-medium">*</span>
        </label>
        <input
          ref={inputRef}
          type="text"
          defaultValue={address}
          onChange={(e) => setAddress(e.target.value)}
          className={inputCls}
          placeholder={t("addressPlaceholder")}
        />
        <p className="text-xs text-charcoal-400 mt-1">
          {t("addressHint")}
        </p>
      </div>

      {/* City + Region auto-filled */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("cityLabel")}</label>
          <MunicipalityCombobox
            value={city}
            onSelect={(m) => {
              setCity(m.name);
              setRegion(m.region);
              onRegionChange(m.region);
            }}
            onManualEntry={(manualCity, manualRegion) => {
              setCity(manualCity);
              setRegion(manualRegion);
              onRegionChange(manualRegion);
            }}
            className={inputCls}
            placeholder={t("cityPlaceholder")}
          />
          {city ? (
            <p className="text-xs text-charcoal-400 mt-1">{t("cityHint")}</p>
          ) : (
            <p className="text-xs text-warning-700 mt-1">{t("cityRequired")}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-charcoal-700 mb-1.5">
            {t("regionLabel")} <span className="text-moss-500 font-medium">*</span>
          </label>
          <input
            type="text"
            value={isEn && region ? (getRegionByDbValue(region)?.nameEn ?? region) : region}
            readOnly
            className="w-full border border-[#ebebeb] rounded-xl px-4 py-2.5 text-base bg-charcoal-50 text-charcoal-500 cursor-default focus:outline-none"
            placeholder={t("regionPlaceholder")}
          />
          <p className="text-xs text-charcoal-400 mt-1">
            {t("regionHint")}
          </p>
        </div>
      </div>

      {/* Map */}
      {position ? (
        <div>
          <label className="block text-sm font-medium text-charcoal-700 mb-2">
            {t("mapLabel")}
            <span className="text-xs font-normal text-charcoal-400 ml-2">
              {t("mapAdjust")}
            </span>
          </label>
          <div className="h-64 rounded-2xl overflow-hidden border border-[#ebebeb]">
            <MapView
              position={position}
              onDragEnd={handleDragEnd}
            />
          </div>
          <p className="text-xs text-charcoal-400 mt-1.5">
            Lat {position.lat.toFixed(5)}, Lng {position.lng.toFixed(5)}
          </p>
        </div>
      ) : (
        <div className="h-48 rounded-2xl border-2 border-dashed border-[#ebebeb] flex items-center justify-center">
          <p className="text-sm text-charcoal-400 text-center">
            {t("mapNoAddress")}
          </p>
        </div>
      )}

      {/* Save */}
      <p className="mt-6 text-xs text-charcoal-400">{t("requiredFields")}</p>
      <div className="pt-2 flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-action text-white px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-action-hover transition-colors disabled:opacity-50"
        >
          {saving ? tCommon("saving") : justSaved ? tCommon("saved") : tCommon("save")}
        </button>
        {saveError && <p className="text-sm text-error-500">{saveError}</p>}
      </div>
    </div>
  );
}

// ── Map + draggable marker ────────────────────────────────────────────────────

function MapView({
  position,
  onDragEnd,
}: {
  position: { lat: number; lng: number };
  onDragEnd: (e: google.maps.MapMouseEvent) => void;
}) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _map = useMap();
  return (
    <Map
      defaultCenter={position}
      center={position}
      defaultZoom={14}
      gestureHandling="cooperative"
      disableDefaultUI={false}
      mapId="kabanalouer-edit"
    >
      <AdvancedMarker
        position={position}
        draggable
        onDragEnd={onDragEnd}
      />
    </Map>
  );
}

// ── Public export (wraps with APIProvider) ────────────────────────────────────

export default function LocationSection({
  listingId,
  userId,
  initialAddress,
  initialCity,
  initialRegion,
  initialLat,
  initialLng,
  onRegionChange,
  onSaved,
}: {
  listingId: string;
  userId: string;
  initialAddress: string;
  initialCity: string;
  initialRegion: string;
  initialLat: number | null;
  initialLng: number | null;
  onRegionChange: (region: string) => void;
  onSaved?: (hasPosition: boolean, city: string | null, region: string) => void;
}) {
  const mapLanguage = useLocale() === "en" ? "en" : "fr";
  const t = useTranslations("listings.location");
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="bg-warning-50 border border-warning-200 rounded-xl p-4 text-sm text-warning-700">
        <p className="font-medium mb-1">{t("apiMissingTitle")}</p>
        <p>
          Ajoutez{" "}
          <code className="bg-warning-100 px-1 rounded">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code>{" "}
          dans vos variables d&apos;environnement Vercel.
        </p>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language={mapLanguage} region="CA">
      <LocationForm
        listingId={listingId}
        userId={userId}
        initial={{
          address: initialAddress,
          city: initialCity,
          region: initialRegion,
          lat: initialLat,
          lng: initialLng,
        }}
        onRegionChange={onRegionChange}
        onSaved={onSaved}
      />
    </APIProvider>
  );
}
