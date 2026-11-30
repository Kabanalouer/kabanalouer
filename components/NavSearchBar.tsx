"use client";

import React, { useState, useRef, useEffect, useMemo, Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import FiltersModal from "./chalets/FiltersModal";
import { useTranslations, useLocale } from "next-intl";
import { localePath } from "@/lib/localePath";
import { DOGS_MAX_LIMIT } from "@/lib/dogPolicy";
import { REGIONS } from "@/lib/regions";
import { loadMunicipalities } from "@/lib/loadMunicipalities";
import type { Municipality } from "@/lib/municipalities";
import { rankDestinations, resolveDestination, type DestCandidate, type DestItem } from "@/lib/destinationSearch";

// ── Constants ────────────────────────────────────────────────────────────────
// Avant : même liste de 14 régions codée en dur que l'ex-SearchBar.tsx
// (divergente de lib/regions.ts, 15 régions — il manquait Bas-Saint-Laurent).
// Maintenant dérivée de REGIONS (lib/regions.ts), comme SearchBar.tsx.


const REGION_NAMES = REGIONS.map((r) => r.dbValue);
const REGION_SLUG_BY_NAME = new Map(REGIONS.map((r) => [r.dbValue, r.slug]));
const REGION_EN_SLUG_BY_NAME = new Map(REGIONS.map((r) => [r.dbValue, r.slugEn]));
const REGION_EN_NAME_BY_NAME = new Map(REGIONS.map((r) => [r.dbValue, r.nameEn]));

const RECENT_KEY = "kbl_recent_dest";

function loadRecent(): DestItem[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); }
  catch { return []; }
}
function saveRecent(item: DestItem) {
  try {
    const prev = loadRecent().filter((r) => !(r.type === item.type && r.value === item.value));
    localStorage.setItem(RECENT_KEY, JSON.stringify([item, ...prev].slice(0, 5)));
  } catch { /* noop */ }
}

// ── Calendar helpers ──────────────────────────────────────────────────────────

function toISO(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
function formatShort(iso: string, intlLocale: string): string {
  const [year, m, d] = iso.split("-").map(Number);
  return new Date(year, m - 1, d).toLocaleDateString(intlLocale, { day: "numeric", month: "short" });
}
function getMonthGrid(year: number, month: number): (number | null)[] {
  const firstDay = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  return [...Array(firstDay).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
}

// ── CalendarMonth ─────────────────────────────────────────────────────────────

function CalendarMonth({
  year, month, today, checkin, checkout, hoverDate,
  onDayClick, onDayEnter, onDayLeave,
  showPrev, showNext, onPrev, onNext, locale,
}: {
  year: number; month: number; today: string;
  checkin: string; checkout: string; hoverDate: string;
  onDayClick: (d: string) => void; onDayEnter: (d: string) => void; onDayLeave: () => void;
  showPrev: boolean; showNext: boolean; onPrev: () => void; onNext: () => void;
  locale: string;
}) {
  const intlLocale = locale === "en" ? "en-CA" : "fr-CA";
  const monthHeader = new Date(year, month, 1).toLocaleDateString(intlLocale, { month: "long", year: "numeric" });
  const dayNames = Array.from({ length: 7 }, (_, i) =>
    new Date(2025, 0, 5 + i).toLocaleDateString(intlLocale, { weekday: "short" }).replace(".", "")
  );
  const days = getMonthGrid(year, month);
  const effectiveEnd = checkout || (checkin && hoverDate > checkin ? hoverDate : "");
  return (
    <div className="select-none w-[252px]">
      <div className="flex items-center mb-4">
        <button onClick={onPrev} className={`p-1.5 rounded-lg transition-colors ${showPrev ? "hover:bg-charcoal-50 text-charcoal-600" : "invisible"}`}>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
        </button>
        <p className="flex-1 text-center text-sm font-semibold text-charcoal-800 capitalize">{monthHeader}</p>
        <button onClick={onNext} className={`p-1.5 rounded-lg transition-colors ${showNext ? "hover:bg-charcoal-50 text-charcoal-600" : "invisible"}`}>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
      <div className="grid grid-cols-7 mb-1">
        {dayNames.map((d) => (
          <div key={d} className="h-8 flex items-center justify-center text-xs font-medium text-charcoal-400 uppercase tracking-wide">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day, i) => {
          if (day === null) return <div key={`e-${i}`} className="h-9" />;
          const ds = toISO(year, month, day);
          const isPast = ds < today;
          const isStart = ds === checkin;
          const isEnd = ds === checkout;
          const isHoverEnd = !checkout && !!checkin && ds === hoverDate && ds > checkin;
          const inRange = !!checkin && !!effectiveEnd && ds > checkin && ds < effectiveEnd;
          const hasRange = !!(checkin && effectiveEnd);
          return (
            <div key={ds} className="relative h-9 flex items-center justify-center">
              {isStart && hasRange && <div className="absolute inset-y-1 left-1/2 right-0 bg-primary/10" />}
              {(isEnd || isHoverEnd) && <div className="absolute inset-y-1 left-0 right-1/2 bg-primary/10" />}
              {inRange && <div className="absolute inset-y-1 left-0 right-0 bg-primary/10" />}
              <button
                disabled={isPast}
                onClick={() => !isPast && onDayClick(ds)}
                onMouseEnter={() => !isPast && onDayEnter(ds)}
                onMouseLeave={onDayLeave}
                className={["relative z-10 w-9 h-9 flex items-center justify-center text-sm rounded-full transition-all",
                  isPast ? "text-charcoal-300 cursor-not-allowed" :
                  isStart || isEnd ? "bg-action text-white font-semibold shadow-sm" :
                  isHoverEnd ? "bg-primary/25 text-primary font-medium" :
                  "hover:bg-charcoal-50 text-charcoal-800 cursor-pointer"].join(" ")}
              >{day}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── NavSearchBarInner ─────────────────────────────────────────────────────────

function NavSearchBarInner() {
  const t = useTranslations("searchBar");
  const locale = useLocale();
  const intlLocale = locale === "en" ? "en-CA" : "fr-CA";
  // Nom affiché de la région (nameEn en anglais) — la valeur envoyée dans
  // la requête reste toujours le dbValue français.
  const regionLabel = (dbValue: string) => locale === "en" ? REGION_EN_NAME_BY_NAME.get(dbValue) ?? dbValue : dbValue;
  const displayLabel = (item: DestItem) => item.type === "region" ? regionLabel(item.value) : item.label;
  const router = useRouter();
  const searchParams = useSearchParams();
  // Sur la page de résultats, le bouton Filtres est dans la rangée au-dessus de la liste
  const pathname = usePathname().replace(/\/$/, "");
  const onResultsPage = ["/chalets", "/cabins", "/en/chalets", "/en/cabins"].includes(pathname);
  const now = new Date();
  const today = now.toISOString().split("T")[0];

  const initRegion = searchParams.get("region") ?? "";
  const initCity = searchParams.get("city") ?? "";
  const initCheckin = searchParams.get("checkin") ?? "";
  const initCheckout = searchParams.get("checkout") ?? "";
  const initCapacity = searchParams.get("capacity") ?? "";
  const initDogsParam = searchParams.get("dogs") ?? "";
  const initMinBedrooms = searchParams.get("minBedrooms") ?? undefined;
  const initMinBeds = searchParams.get("minBeds") ?? undefined;
  const initMinBathrooms = searchParams.get("minBathrooms") ?? undefined;
  const initAmenities = searchParams.get("amenities") ?? undefined;

  const [destInput, setDestInput] = useState(initRegion ? regionLabel(initRegion) : initCity);
  const [destSelected, setDestSelected] = useState<DestItem | null>(
    initRegion ? { label: regionLabel(initRegion), type: "region", value: initRegion }
    : initCity ? { label: initCity, type: "city", value: initCity }
    : null
  );
  const [checkin, setCheckin] = useState(initCheckin);
  const [checkout, setCheckout] = useState(initCheckout);
  const [adults, setAdults] = useState(parseInt(initCapacity) || 0);
  const [children, setChildren] = useState(0);
  const [babies, setBabies] = useState(0);
  const [pets, setPets] = useState(Math.min(parseInt(initDogsParam) || 0, DOGS_MAX_LIMIT));
  const [activeField, setActiveField] = useState<"dest" | "dates" | "guests" | null>(null);
  const [hoverDate, setHoverDate] = useState("");
  const [leftYear, setLeftYear] = useState(now.getFullYear());
  const [leftMonth, setLeftMonth] = useState(now.getMonth());
  const [cities, setCities] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<DestItem[]>([]);
  // Liste officielle des municipalités : chargée à l'ouverture de « Destination ».
  const [municipalities, setMunicipalities] = useState<Municipality[] | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Villes avec au moins une annonce publiée (pas la source des suggestions
  // — voir municipalities ci-dessus — seulement pour savoir si
  // /chalets/[région]/[ville] existe pour une municipalité donnée, voir handleSearch()).
  useEffect(() => {
    fetch("/api/listings/locations").then(r => r.json()).then(d => setCities(d.cities ?? [])).catch(() => {});
    setRecentSearches(loadRecent());
  }, []);

  useEffect(() => {
    if (activeField === "dest" && !municipalities) loadMunicipalities().then(setMunicipalities).catch(() => {});
  }, [activeField, municipalities]);

  useEffect(() => {
    if (!activeField) return;
    const h = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setActiveField(null);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [activeField]);

  // Correspondance tolérante partagée avec la barre de l'accueil (lib/destinationSearch.ts).
  const regionCandidates = useMemo<DestCandidate[]>(
    () => REGIONS.map((r) => ({ item: { label: regionLabel(r.dbValue), type: "region", value: r.dbValue }, names: [r.dbValue, r.nameEn] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale]
  );
  const toCityCandidates = (list: Municipality[]): DestCandidate[] =>
    list.map((m) => ({ item: { label: m.name, type: "city", value: m.name }, names: [m.name] }));
  const cityCandidates = useMemo(() => toCityCandidates(municipalities ?? []), [municipalities]);
  const ranked = useMemo(
    () => rankDestinations(destInput, regionCandidates, cityCandidates, { regions: 4, cities: 4 }),
    [destInput, regionCandidates, cityCandidates]
  );
  const suggestions = ranked.items;
  const [destError, setDestError] = useState(false);
  const [highlight, setHighlight] = useState(0);

  const handleDestSelect = (item: DestItem) => {
    setDestSelected(item);
    setDestError(false);
    setDestInput(displayLabel(item));
    saveRecent(item);
    setRecentSearches(loadRecent());
    setActiveField("dates");
  };

  const handleSearch = async () => {
    // Destination tapée sans choisir de suggestion : correspondance exacte ou
    // sans ambiguïté seulement ; sinon on bloque et on rouvre la liste.
    let active: DestItem | null = destSelected;
    if (!active && destInput.trim()) {
      const list = municipalities ?? (await loadMunicipalities().catch(() => [] as Municipality[]));
      active = resolveDestination(rankDestinations(destInput, regionCandidates, toCityCandidates(list), { regions: 4, cities: 4 }));
      if (!active) {
        setDestError(true);
        setActiveField("dest");
        return;
      }
      setDestSelected(active);
      setDestInput(displayLabel(active));
    }
    setActiveField(null);

    const noFilters = !checkin && !checkout && adults === 0 && children === 0 && babies === 0 && pets === 0;

    const isEn = locale === "en";

    if (active?.type === "region" && noFilters) {
      const slug = isEn ? REGION_EN_SLUG_BY_NAME.get(active.value) : REGION_SLUG_BY_NAME.get(active.value);
      if (slug) { router.push(isEn ? `/en/cabins/${slug}` : `/chalets/${slug}`); return; }
    }

    // Ville reconnue dans la liste officielle (no dates, no guests) → sa
    // page SEO dédiée (région-scopée, /chalets/[région]/[ville]) si elle a
    // des annonces publiées (sinon 404), sinon la page de sa région parente.
    if (active?.type === "city" && noFilters) {
      const list = municipalities ?? (await loadMunicipalities().catch(() => []));
      const municipality = list.find((m) => m.name === active.value);
      if (municipality) {
        const regionSlug = isEn ? REGION_EN_SLUG_BY_NAME.get(municipality.region) : REGION_SLUG_BY_NAME.get(municipality.region);
        if (regionSlug) {
          router.push(
            cities.includes(municipality.name)
              ? (isEn ? `/en/cabins/${regionSlug}/${municipality.slug}` : `/chalets/${regionSlug}/${municipality.slug}`)
              : (isEn ? `/en/cabins/${regionSlug}` : `/chalets/${regionSlug}`)
          );
          return;
        }
      }
    }

    const params = new URLSearchParams();
    if (active) {
      if (active.type === "region") params.set("region", active.value);
      else params.set("city", active.value);
    }
    if (checkin) params.set("checkin", checkin);
    if (checkout) params.set("checkout", checkout);
    const totalCapacity = adults + children + babies;
    if (totalCapacity > 0) params.set("capacity", String(totalCapacity));
    if (pets > 0) params.set("dogs", String(pets));
    router.push(localePath(`/chalets${params.toString() ? `?${params.toString()}` : ""}`, locale));
  };

  const rightMonth = leftMonth === 11 ? 0 : leftMonth + 1;
  const rightYear = leftMonth === 11 ? leftYear + 1 : leftYear;
  const canGoPrev = leftYear > now.getFullYear() || (leftYear === now.getFullYear() && leftMonth > now.getMonth());
  const goPrev = () => leftMonth === 0 ? (setLeftYear(y => y - 1), setLeftMonth(11)) : setLeftMonth(m => m - 1);
  const goNext = () => leftMonth === 11 ? (setLeftYear(y => y + 1), setLeftMonth(0)) : setLeftMonth(m => m + 1);

  const handleDayClick = (ds: string) => {
    if (!checkin || (checkin && checkout)) { setCheckin(ds); setCheckout(""); }
    else if (ds > checkin) { setCheckout(ds); setActiveField(null); setHoverDate(""); }
    else { setCheckin(ds); setCheckout(""); }
  };

  const destLabel = destSelected ? displayLabel(destSelected) : null;
  const datesLabel = checkin ? `${formatShort(checkin, intlLocale)}${checkout ? ` – ${formatShort(checkout, intlLocale)}` : ""}` : null;
  const totalGuests = adults + children + babies;
  const guestsLabel = totalGuests > 0 ? t(totalGuests >= 40 ? "guestsCountMax" : "guestsCount", { count: totalGuests }) : null;
  const popularRegions: DestItem[] = REGION_NAMES.slice(0, 5).map(r => ({ label: regionLabel(r), type: "region", value: r }));

  const filtersCurrentParams = {
    region: initRegion || undefined,
    city: initCity || undefined,
    checkin: initCheckin || undefined,
    checkout: initCheckout || undefined,
    capacity: initCapacity || undefined,
    dogs: initDogsParam || undefined,
    accessible: searchParams.get("accessible") || undefined,
  };

  return (
    <>
      {/* Desktop: pill + filtres ──────────────────────────────────────── */}
      <div className="hidden lg:flex items-center gap-2 lg:gap-0 xl:gap-2">
      <div
        ref={containerRef}
        className="flex items-center border border-[#dddddd] rounded-full bg-white shadow-sm hover:shadow-md transition-shadow"
      >
        {/* ── Destination ── */}
        <div className="relative">
          <button
            onClick={() => setActiveField(activeField === "dest" ? null : "dest")}
            className={`flex items-center px-5 py-3 rounded-full transition-colors min-w-[99px] xl:min-w-[130px] ${activeField === "dest" ? "bg-charcoal-50" : "hover:bg-charcoal-50/60"}`}
          >
            <span className={`text-sm font-medium leading-none truncate max-w-[120px] ${destLabel ? "text-charcoal-700" : "text-charcoal-400"}`}>
              {destLabel ?? t("destinationPlaceholder")}
            </span>
          </button>

          {activeField === "dest" && (
            <div className="absolute top-[calc(100%+8px)] left-0 bg-white rounded-2xl shadow-xl border border-[#ebebeb] z-[9999] w-[300px] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#ebebeb]">
                <input
                  type="text"
                  value={destInput}
                  onChange={(e) => { setDestInput(e.target.value); setDestSelected(null); setDestError(false); setHighlight(0); }}
                  onKeyDown={(e) => {
                    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && suggestions.length) {
                      e.preventDefault();
                      const d = e.key === "ArrowDown" ? 1 : -1;
                      setHighlight((h) => (h + d + suggestions.length) % suggestions.length);
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      const item = suggestions[highlight] ?? suggestions[0];
                      if (destInput.trim() && !destSelected && item) handleDestSelect(item);
                      else if (!destInput.trim() || destSelected) void handleSearch();
                    }
                  }}
                  placeholder={t("regionOrCity")}
                  autoFocus
                  className="w-full text-base outline-none text-charcoal-700 placeholder-charcoal-400"
                />
              </div>
              <div className="max-h-[220px] overflow-y-auto">
                {destError && (
                  <p role="alert" className="mx-4 mt-3 mb-1 rounded-lg bg-warning-50 border border-warning-200 px-3 py-2 text-sm font-medium text-warning-800">
                    {t("chooseDestination")}
                  </p>
                )}
                {destInput.trim() && ranked.fuzzy && (
                  <div className="px-4 pt-3 pb-1">
                    <p className="text-xs font-semibold text-charcoal-400 uppercase tracking-wide">{t("didYouMean")}</p>
                  </div>
                )}
                {!destInput.trim() ? (
                  <>
                    <div className="px-4 pt-3 pb-1">
                      <p className="text-xs font-semibold text-charcoal-400 uppercase tracking-wide">
                        {recentSearches.length > 0 ? t("recentLabel") : t("popularRegions")}
                      </p>
                    </div>
                    {(recentSearches.length > 0 ? recentSearches : popularRegions).map((item, i) => (
                      <button
                        key={i}
                        onMouseDown={(e) => { e.preventDefault(); handleDestSelect(item); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-charcoal-50 text-left transition-colors"
                      >
                        <svg className="w-4 h-4 text-charcoal-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          {recentSearches.length > 0
                            ? <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            : <><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></>
                          }
                        </svg>
                        <div className="min-w-0">
                          <p className="text-sm text-charcoal-800 truncate">{displayLabel(item)}</p>
                          <p className="text-xs text-charcoal-400">{item.type === "region" ? t("typeRegion") : t("typeCity")}</p>
                        </div>
                      </button>
                    ))}
                  </>
                ) : suggestions.length > 0 ? (
                  suggestions.map((item, i) => (
                    <button
                      key={i}
                      onMouseDown={(e) => { e.preventDefault(); handleDestSelect(item); }}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 hover:bg-charcoal-50 text-left transition-colors${i === highlight ? " bg-charcoal-50" : ""}`}
                    >
                      <svg className="w-4 h-4 text-charcoal-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <div className="min-w-0">
                        <p className="text-sm text-charcoal-800 truncate">{displayLabel(item)}</p>
                        <p className="text-xs text-charcoal-400">{item.type === "region" ? t("typeRegion") : t("typeCity")}</p>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-5 text-sm text-charcoal-400 text-center">{t("noDestination")}</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="w-px h-7 bg-[#ebebeb] shrink-0" />

        {/* ── Dates ── */}
        <div className="relative">
          <button
            onClick={() => setActiveField(activeField === "dates" ? null : "dates")}
            className={`flex items-center px-5 py-3 rounded-full transition-colors min-w-[94px] xl:min-w-[120px] ${activeField === "dates" ? "bg-charcoal-50" : "hover:bg-charcoal-50/60"}`}
          >
            <span className={`text-sm font-medium leading-none whitespace-nowrap ${datesLabel ? "text-charcoal-700" : "text-charcoal-400"}`}>
              {datesLabel ?? t("datesLabel")}
            </span>
          </button>

          {activeField === "dates" && (
            <div className="absolute top-[calc(100%+8px)] left-1/2 -translate-x-1/2 bg-white rounded-2xl shadow-2xl border border-[#ebebeb] p-5 z-[9999]">
              <div className="flex gap-6">
                <CalendarMonth
                  year={leftYear} month={leftMonth} today={today}
                  checkin={checkin} checkout={checkout} hoverDate={hoverDate}
                  onDayClick={handleDayClick} onDayEnter={setHoverDate} onDayLeave={() => setHoverDate("")}
                  showPrev={canGoPrev} showNext={false} onPrev={goPrev} onNext={goNext}
                  locale={locale}
                />
                <div className="w-px bg-[#ebebeb]" />
                <CalendarMonth
                  year={rightYear} month={rightMonth} today={today}
                  checkin={checkin} checkout={checkout} hoverDate={hoverDate}
                  onDayClick={handleDayClick} onDayEnter={setHoverDate} onDayLeave={() => setHoverDate("")}
                  showPrev={false} showNext onPrev={goPrev} onNext={goNext}
                  locale={locale}
                />
              </div>
              {(checkin || checkout) && (
                <div className="mt-4 pt-3 border-t border-[#ebebeb] flex justify-end">
                  <button
                    onClick={() => { setCheckin(""); setCheckout(""); setHoverDate(""); }}
                    className="text-sm text-charcoal-500 hover:text-charcoal-800 underline underline-offset-2 transition-colors"
                  >
                    {t("clearDatesLong")}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="w-px h-7 bg-[#ebebeb] shrink-0" />

        {/* ── Voyageurs ── */}
        <div className="relative">
          <button
            onClick={() => setActiveField(activeField === "guests" ? null : "guests")}
            className={`flex items-center px-5 py-3 rounded-full transition-colors min-w-[84px] xl:min-w-[110px] ${activeField === "guests" ? "bg-charcoal-50" : "hover:bg-charcoal-50/60"}`}
          >
            <span className={`text-sm font-medium leading-none whitespace-nowrap ${guestsLabel ? "text-charcoal-700" : "text-charcoal-400"}`}>
              {guestsLabel ?? t("guestsPlaceholder")}
            </span>
          </button>

          {activeField === "guests" && (
            <div className="absolute top-[calc(100%+8px)] right-0 bg-white rounded-2xl shadow-xl border border-[#ebebeb] z-[9999] w-[300px]">
              {([
                { label: t("adults"), sub: t("adultsSub"), val: adults,
                  onDecr: () => setAdults((v) => Math.max(0, v - 1)),
                  onIncr: () => setAdults((v) => v + 1),
                  decrDis: adults === 0 || (adults === 1 && children + babies > 0),
                  incrDis: totalGuests >= 40 },
                { label: t("children"), sub: t("childrenSub"), val: children,
                  onDecr: () => setChildren((v) => Math.max(0, v - 1)),
                  onIncr: () => { setChildren((v) => v + 1); if (adults === 0) setAdults(1); },
                  decrDis: children === 0,
                  incrDis: adults === 0 ? totalGuests >= 39 : totalGuests >= 40 },
                { label: t("babies"), sub: t("babiesSub"), val: babies,
                  onDecr: () => setBabies((v) => Math.max(0, v - 1)),
                  onIncr: () => { setBabies((v) => v + 1); if (adults === 0) setAdults(1); },
                  decrDis: babies === 0,
                  incrDis: adults === 0 ? totalGuests >= 39 : totalGuests >= 40 },
                { label: t("pets"), sub: t("petsSub"), val: pets,
                  onDecr: () => setPets((v) => Math.max(0, v - 1)),
                  onIncr: () => setPets((v) => v + 1),
                  decrDis: pets === 0, incrDis: pets >= DOGS_MAX_LIMIT },
              ] as Array<{ label: string; sub: string; val: number; onDecr: () => void; onIncr: () => void; decrDis: boolean; incrDis: boolean }>).map(({ label, sub, val, onDecr, onIncr, decrDis, incrDis }, idx, arr) => (
                <div key={label}>
                  <div className="flex items-center justify-between px-5 py-4">
                    <div className="self-start text-left">
                      <p className="text-sm font-medium text-charcoal-800">{label}</p>
                      <p className="text-xs text-charcoal-400 mt-0.5">{sub}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); onDecr(); }}
                        disabled={decrDis}
                        className="w-8 h-8 rounded-full border border-[#ebebeb] flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg>
                      </button>
                      <span className="w-5 text-center text-sm font-medium text-charcoal-800">{val}</span>
                      <button
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); onIncr(); }}
                        disabled={incrDis}
                        className="w-8 h-8 rounded-full border border-[#ebebeb] flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                      </button>
                    </div>
                  </div>
                  {idx < arr.length - 1 && <div className="mx-5 border-t border-[#ebebeb]" />}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Search button */}
        <button
          onClick={handleSearch}
          aria-label={t("searchAriaLabel")}
          className="m-1.5 w-9 h-9 bg-action text-white rounded-full flex items-center justify-center shrink-0 hover:bg-action-hover transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>
      </div>

      {/* Filtres button (desktop) */}
      {!onResultsPage && (
        <FiltersModal
          currentParams={filtersCurrentParams}
          initialMinBedrooms={initMinBedrooms}
          initialMinBeds={initMinBeds}
          initialMinBathrooms={initMinBathrooms}
          initialAmenities={initAmenities}
        />
      )}
      </div>{/* end desktop wrapper */}

    </>
  );
}

// ── Export with Suspense ──────────────────────────────────────────────────────

export default function NavSearchBar() {
  return (
    <Suspense fallback={
      <div className="hidden lg:block h-[52px] w-[430px] rounded-full border border-[#ebebeb] bg-white" />
    }>
      <NavSearchBarInner />
    </Suspense>
  );
}
