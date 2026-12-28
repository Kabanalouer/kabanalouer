"use client";

import { trackEvent } from "@/lib/analytics";
import { KEROUL_AMENITY_ID, kerouLevelOf, type KerouLevel } from "@/lib/accessibility";
import { useState, useRef, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import LinkInTextWarning from "@/components/dashboard/LinkInTextWarning";
import PreviewModal from "./PreviewModal";
import DeleteListingModal from "./DeleteListingModal";
import { createClient } from "@/lib/supabase/client";
import AmenitiesPicker from "./AmenitiesPicker";
import NearbyActivitiesPicker from "./NearbyActivitiesPicker";
import PhotoUpload, { MIN_PHOTOS } from "./PhotoUpload";
import RoomsSection from "./RoomsSection";
import LocationSection from "./LocationSection";
import AvailabilityCalendar, { type BlockedEntry } from "./AvailabilityCalendar";
import ICalSync, { UnlinkIcalButton } from "./ICalSync";
import type { PhotoItem } from "@/lib/photo";
import PromotionsSection from "./PromotionsSection";
import FeaturedListingSection from "./FeaturedListingSection";
import { BOOSTS_ENABLED } from "@/lib/featuredConfig";
import { buildListingPath } from "@/lib/listingUrl";
import AnalyseSection from "./AnalyseSection";
import CustomSlugField from "./CustomSlugField";
import TranslateButton, { HELPER_BUTTON_CLASSNAME } from "./TranslateButton";
import { computeScore, getScoreLevel } from "@/lib/listingScore";
import { safeHttpUrl } from "@/lib/safeUrl";
import { useAutosave } from "@/lib/useAutosave";
import { getAmenityLabels, type AmenityValue } from "@/lib/amenities-catalog";
import { localePath } from "@/lib/localePath";
import { locationProblem } from "@/lib/listingLocation";
import GooglePlacePicker from "@/components/dashboard/GooglePlacePicker";
import { formatPercent } from "@/lib/formatNumber";
import {
  DOGS_MAX_LIMIT, DOG_SIZE_LIMITS, dogSizeLabel,
  type DogSizeLimit, type DogFeeType,
} from "@/lib/dogPolicy";
import { ACCESSIBILITY_GROUPS, type AccessibilityFeatureId } from "@/lib/accessibility";


type FormState = {
  title: string;
  title_en: string;
  description: string;
  description_en: string;
  region: string;
  address: string;
  capacity: number;
  bedrooms: number;
  bathrooms: number;
  price_low: number;
  price_high: number;
  price_peak: number;
  amenities: AmenityValue[];
  photos: PhotoItem[];
  citq_number: string;
  checkin_time: string;
  checkout_time: string;
  dogs_allowed: boolean;
  dogs_max: number | null;
  dogs_size_limit: DogSizeLimit | null;
  dogs_fee_type: DogFeeType | null;
  dogs_fee_amount: number | null;
  reduced_mobility: boolean;
  accessibility_features: AccessibilityFeatureId[];
  smoking_allowed: boolean;
  min_age: number;
  cleaning_fee_included: boolean | null;
  cleaning_fee_amount: number | null;
  min_nights: number;
  max_nights: number | null;
  checkin_type: "autonomous" | "in_person";
  nearby_activities: string[];
  price_on_request: boolean;
};

function timeSlots(startH: number, endH: number): string[] {
  const slots: string[] = [];
  for (let h = startH; h <= endH; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`);
    if (h < endH) slots.push(`${String(h).padStart(2, "0")}:30`);
  }
  return slots;
}

const CHECKIN_SLOTS = timeSlots(8, 23);
const CHECKOUT_SLOTS = timeSlots(7, 18);

type SectionId =
  | "photos"
  | "titre"
  | "description"
  | "capacite"
  | "chambres"
  | "equipements"
  | "proximite"
  | "calendrier"
  | "localisation"
  | "tarifs"
  | "infos"
  | "lienPersonnalise"
  | "promotions"
  | "analyse"
  | "vedette"
  | "publier";

const SECTIONS: Array<{
  id: SectionId;
  sectionKey: string;
  isComplete: (f: FormState) => boolean;
}> = [
  { id: "titre",        sectionKey: "title",     isComplete: (f) => f.title.trim().length > 0 },
  { id: "description",  sectionKey: "description", isComplete: (f) => f.description.trim().length >= DESC_MIN },
  { id: "photos",       sectionKey: "photos",    isComplete: (f) => (f.photos as PhotoItem[]).length >= MIN_PHOTOS },
  { id: "capacite",     sectionKey: "capacity",  isComplete: (f) => f.capacity > 0 && f.bedrooms > 0 },
  { id: "chambres",     sectionKey: "rooms",     isComplete: () => true },
  { id: "equipements",  sectionKey: "amenities", isComplete: (f) => f.amenities.length >= 3 },
  { id: "localisation", sectionKey: "location",  isComplete: (f) => f.region.trim().length > 0 },
  { id: "proximite",    sectionKey: "nearby",    isComplete: () => true },
  { id: "infos",        sectionKey: "general",   isComplete: (f) => f.citq_number.length === 6 },
  { id: "tarifs",       sectionKey: "pricing",   isComplete: (f) => f.price_on_request || f.price_low >= 10 },
  { id: "calendrier",   sectionKey: "calendar",  isComplete: () => true },
  { id: "lienPersonnalise", sectionKey: "customSlug", isComplete: () => true },
  { id: "promotions",   sectionKey: "promotions", isComplete: () => true },
  { id: "analyse",      sectionKey: "analysis",  isComplete: () => true },
];

// Fields saved per section
const SECTION_FIELDS: Record<SectionId, (keyof FormState)[]> = {
  photos:       ["photos"],
  titre:        ["title", "title_en"],
  description:  ["description", "description_en"],
  capacite:     ["capacity", "bedrooms", "bathrooms"],
  equipements:  ["amenities"],
  proximite:    ["nearby_activities"],
  chambres:     [],
  calendrier:   [],
  localisation: [],
  tarifs:       ["price_low", "price_on_request"],
  infos:        ["citq_number", "checkin_time", "checkout_time", "dogs_allowed", "dogs_max", "dogs_size_limit", "dogs_fee_type", "dogs_fee_amount", "reduced_mobility", "accessibility_features", "smoking_allowed", "min_age", "checkin_type", "cleaning_fee_included", "cleaning_fee_amount", "min_nights", "max_nights"],
  lienPersonnalise: [],
  promotions:   [],
  analyse:      [],
  vedette:      [],
  publier:      [],
};

const inputCls =
  "w-full border border-[#ebebeb] rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition";

const INDICATOR_SECTION_IDS = new Set<SectionId>([
  "photos", "titre", "description", "capacite", "chambres",
  "equipements", "proximite", "tarifs", "calendrier", "localisation", "infos",
  "lienPersonnalise", "promotions",
]);
const TITLE_MAX = 50;
const DESC_MAX = 2500;
const DESC_MIN = 500;
// Échantillon réaliste (~490 caractères) utilisé uniquement pour mesurer la
// hauteur qu'occuperait un texte de cette longueur, jamais affiché.
const DESC_MIN_HEIGHT_SAMPLE =
  "Ce chalet en bois rond vous accueille avec un spa extérieur, une piscine intérieure chauffée et un accès direct au lac pour des séjours mémorables en groupe. Cinq chambres spacieuses et trois salles de bain complètes permettent de loger confortablement une grande famille ou un groupe d'amis, dans un cadre chaleureux au cœur des Laurentides, entouré de forêt et à quelques minutes des pistes de ski, des sentiers de randonnée et d'un lac où pratiquer la pêche ou le canot toute l'année.";

export default function EditListingForm({
  userId,
  listingId,
  initialData,
  isPublished: initialPublished,
  initialCity,
  initialLat,
  initialLng,
  initialBlocked,
  icalUrl,
  initialGoogle,
  icalLastSync,
  listingCreatedAt,
  viewsListing,
  isAdminReview,
  importStatus,
  importSourceUrl,
  listingNumber,
  initialCustomSlug,
}: {
  userId: string;
  listingId: string;
  initialData: Partial<FormState>;
  isPublished: boolean;
  initialCity: string;
  initialLat: number | null;
  initialLng: number | null;
  initialBlocked: BlockedEntry[];
  icalUrl: string | null;
  initialGoogle: { placeId: string; name: string; rating: number | null; reviewCount: number | null; source: string | null } | null;
  icalLastSync: string | null;
  listingCreatedAt: string;
  viewsListing: number;
  // true quand un admin révise l'annonce de quelqu'un d'autre (accès via la
  // nouvelle politique RLS admin) — jamais vrai pour un proprio sur sa propre
  // annonce, même si son compte a le rôle admin par ailleurs.
  isAdminReview?: boolean;
  importStatus?: string | null;
  // Lien Airbnb original soumis par le proprio — visible en révision admin
  // pour compléter la fiche (ex. section Chambres) avec les bonnes infos.
  importSourceUrl?: string | null;
  // Plus lue : la section Chambres n'est plus exigée pour publier, quelle que soit l'origine de la fiche.
  roomsOptional?: boolean;
  // Numéro d'annonce stable (assigné à la création, jamais modifiable) et
  // lien personnalisé optionnel — voir CLAUDE.md section 9 et
  // components/dashboard/CustomSlugField.tsx.
  listingNumber: number | null;
  initialCustomSlug: string | null;
}) {
  const t = useTranslations("listings");
  const tEdit = useTranslations("listings.edit");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const supabase = createClient();
  const router = useRouter();

  const [form, setForm] = useState<FormState>({
    title: "",
    title_en: "",
    description: "",
    description_en: "",
    region: "",
    address: "",
    capacity: 4,
    bedrooms: 2,
    bathrooms: 1,
    price_low: 0,
    price_high: 0,
    price_peak: 0,
    amenities: [],
    photos: [] as PhotoItem[],
    citq_number: "",
    checkin_time: "16:00",
    checkout_time: "11:00",
    dogs_allowed: false,
    dogs_max: null,
    dogs_size_limit: null,
    dogs_fee_type: null,
    dogs_fee_amount: null,
    reduced_mobility: false,
    accessibility_features: [],
    smoking_allowed: false,
    min_age: 21,
    cleaning_fee_included: null,
    cleaning_fee_amount: null,
    min_nights: 1,
    max_nights: null,
    checkin_type: "autonomous" as const,
    nearby_activities: [],
    price_on_request: true,
    ...initialData,
  });

  const searchParams = useSearchParams();
  // Lien direct vers un champ (ex. ?section=infos#chiens depuis « Mes chalets ») : on y défile après l'affichage de la section
  useEffect(() => {
    const id = window.location.hash.replace("#", "");
    if (!id) return;
    const timer = setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 250);
    return () => clearTimeout(timer);
  }, []);
  const [activeSection, setActiveSection] = useState<SectionId>(
    BOOSTS_ENABLED && searchParams.get("section") === "vedette" ? "vedette"
      : searchParams.get("section") === "calendrier" ? "calendrier"
      : searchParams.get("section") === "publier" ? "publier"
      : searchParams.get("section") === "chambres" ? "chambres"
      : searchParams.get("section") === "infos" ? "infos"
      : searchParams.get("section") === "equipements" ? "equipements"
      : "titre"
  );
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isPublished, setIsPublished] = useState(initialPublished);
  // Vient d'être publiée (offre gratuite) : on bascule sur la section Boost
  // avec un message de succès au-dessus.
  const [justPublished, setJustPublished] = useState(false);
  const [publishLoading, setPublishLoading] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [localImportStatus, setLocalImportStatus] = useState(importStatus ?? null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const canPreview = !!form.title.trim() && form.photos.length > 0;
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [roomsHasBeds, setRoomsHasBeds] = useState(false);
  const [roomsAllHavePhotos, setRoomsAllHavePhotos] = useState(false);
  const [scoreDbData, setScoreDbData] = useState({ bioFilled: false, avatarFilled: false, reviewCount: 0, recentReviewCount: 0 });
  const [scoreDbLoaded, setScoreDbLoaded] = useState(false);
  // Position sur la carte ET ville officielle : un import Airbnb peut avoir une position mais une ville
  // invalide (ex. un nom de MRC), ce que le serveur refuse à la publication.
  const [locationValid, setLocationValid] = useState(
    !!(initialLat && initialLng) && !locationProblem(initialCity, form.region)
  );
  const [showPublishErrors, setShowPublishErrors] = useState(false);
  const [calendarMode, setCalendarMode] = useState<"manual" | "ical">(() => icalUrl ? "ical" : "manual");
  // État vivant du calendrier (les props ne sont lues qu'au chargement de la page).
  // Le lien iCal enregistré détermine la méthode : lien présent = iCal, sinon manuel.
  const [linkedIcalUrl, setLinkedIcalUrl] = useState<string | null>(icalUrl);
  const [blocked, setBlocked] = useState<BlockedEntry[]>(initialBlocked);
  const [calendarVersion, setCalendarVersion] = useState(0);
  const [uniqueContacts, setUniqueContacts] = useState<number>(0);

  const hasManualDates = blocked.some((e) => e.source === "manual");
  // Avertissement seulement dans l'onglet iCal, tant qu'aucun lien n'est enregistré
  const showCalendarWarning = calendarMode === "ical" && !linkedIcalUrl && hasManualDates;

  const refreshBlocked = async () => {
    const { data } = await supabase
      .from("availability")
      .select("date, source")
      .eq("listing_id", listingId)
      .eq("is_blocked", true);
    setBlocked((data ?? []) as BlockedEntry[]);
    setCalendarVersion((v) => v + 1);
  };

  const unlinkIcal = async () => {
    const res = await fetch("/api/sync-ical", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId }),
    });
    if (!res.ok) throw new Error("unlink failed");
    setLinkedIcalUrl(null);
    setCalendarMode("manual");
    await refreshBlocked();
  };

  useEffect(() => {
    supabase
      .from("rooms")
      .select("beds, photos")
      .eq("listing_id", listingId)
      .then(({ data }) => {
        if (!data) return;
        setRoomsHasBeds(
          data.some((r) => {
            const beds = Array.isArray(r.beds) ? (r.beds as { type: string; quantity: number }[]) : [];
            return beds.some((b) => b.quantity > 0);
          })
        );
        setRoomsAllHavePhotos(
          data.length > 0 &&
          data.every((r) => Array.isArray(r.photos) && (r.photos as string[]).length > 0)
        );
      });
  }, [activeSection]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    void Promise.all([
      supabase.from("users").select("bio, avatar_url").eq("id", userId).single(),
      supabase.from("reviews").select("created_at").eq("listing_id", listingId),
    ]).then(([userRes, reviewsRes]) => {
      const u = userRes.data;
      const reviews = reviewsRes.data ?? [];
      setScoreDbData({
        bioFilled: !!u?.bio?.trim(),
        avatarFilled: !!u?.avatar_url?.trim(),
        reviewCount: reviews.length,
        recentReviewCount: reviews.filter((r) => new Date(r.created_at) >= sixMonthsAgo).length,
      });
      setScoreDbLoaded(true);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    supabase
      .from("messages")
      .select("sender_id")
      .eq("listing_id", listingId)
      .eq("receiver_id", userId)
      .then(({ data }) => {
        if (!data) return;
        const distinct = new Set(data.map((m) => m.sender_id as string)).size;
        setUniqueContacts(distinct);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Le numéro CITQ (voir "infos" plus bas) reste un signal visuel incomplet
  // dans le menu, mais ne bloque plus la publication — un proprio doit
  // pouvoir publier sans CITQ renseigné.
  const sectionValid: Partial<Record<SectionId, boolean>> = {
    photos: form.photos.length >= MIN_PHOTOS,
    titre: form.title.trim().length > 0,
    description: form.description.trim().length >= DESC_MIN,
    capacite: form.capacity >= 1 && form.bedrooms >= 1,
    // Chambres : jamais bloquant pour publier (décision de Simon, 2026-12-28) ; l'indicateur reste dans indicatorValid.
    equipements: form.amenities.length >= 3,
    tarifs: form.price_on_request || form.price_low >= 10,
    localisation: locationValid,
  };

  const incompleteSectionIds = (Object.entries(sectionValid) as [SectionId, boolean][])
    .filter(([, valid]) => !valid)
    .map(([id]) => id);

  const allRequiredComplete = incompleteSectionIds.length === 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const hasFutureBlocked = blocked.some((b) => new Date(b.date) >= today);
  const hasAvailability = !!(linkedIcalUrl?.trim()) || hasFutureBlocked;

  const indicatorValid: Partial<Record<SectionId, boolean>> = {
    ...sectionValid,
    chambres: roomsHasBeds && roomsAllHavePhotos,
    proximite: form.nearby_activities.length > 0,
    // Le mode manuel (par défaut) est toujours considéré complet, même sans
    // aucune date bloquée — bloquer des dates est une action optionnelle, pas
    // une étape obligatoire. Le mode iCal reste conditionné à une synchro
    // effective.
    calendrier: calendarMode === "manual" || hasAvailability,
    // "Aucune promotion en ce moment" (case cochée par défaut dans
    // PromotionsSection) est un état volontaire et valide — la section
    // n'exige jamais d'action du proprio.
    promotions: true,
    // Signal visuel uniquement (voir sectionValid ci-dessus, qui ne bloque
    // plus la publication) : CITQ manquant reste affiché comme incomplet.
    infos: form.citq_number.length === 6,
    // Toujours vert, jamais le point rouge "incomplet" : ne pas définir de
    // lien personnalisé n'est pas une erreur, la fiche fonctionne très bien
    // avec son numéro d'annonce par défaut (voir SECTIONS ci-dessus, jamais
    // bloquant pour la publication).
    lienPersonnalise: true,
  };

  const sidebarScore = scoreDbLoaded
    ? computeScore({
        photoCount: form.photos.length,
        title: form.title,
        description: form.description,
        amenities: form.amenities,
        nearbyActivities: form.nearby_activities,
        citqNumber: form.citq_number,
        icalUrl: linkedIcalUrl,
        hasFutureBlocked,
        roomsAllHavePhotos,
        bioFilled: scoreDbData.bioFilled,
        avatarFilled: scoreDbData.avatarFilled,
        reviewCount: scoreDbData.reviewCount,
        recentReviewCount: scoreDbData.recentReviewCount,
      })
    : null;

  const [titleAtLimit, setTitleAtLimit] = useState(false);
  const titleLimitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [descAtLimit, setDescAtLimit] = useState(false);
  const descLimitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [titleSuggestions, setTitleSuggestions] = useState<string[]>([]);
  const titleSuggestionsRef = useRef<HTMLDivElement | null>(null);
  const [titleGenerating, setTitleGenerating] = useState(false);
  const [titleGenError, setTitleGenError] = useState("");
  const [showTitleContextWarning, setShowTitleContextWarning] = useState(false);

  // Popover de suggestions IA (titre) — se ferme sans rien changer au clic
  // en dehors ou à Échap, jamais en remplissant le champ.
  useEffect(() => {
    if (titleSuggestions.length === 0) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (titleSuggestionsRef.current && !titleSuggestionsRef.current.contains(e.target as Node)) {
        setTitleSuggestions([]);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTitleSuggestions([]);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [titleSuggestions.length]);

  const [descGenerating, setDescGenerating] = useState(false);
  const [descGenError, setDescGenError] = useState("");
  const [showDescContextWarning, setShowDescContextWarning] = useState(false);
  const [savedDescription, setSavedDescription] = useState<string | null>(null);
  const descFrTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const descEnTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const descMeasureRef = useRef<HTMLTextAreaElement | null>(null);
  const [descMinHeightPx, setDescMinHeightPx] = useState<number | null>(null);

  // Auto-resize des textareas Description — même technique que les légendes
  // de photo (PhotoUpload.tsx) : hauteur recalculée depuis scrollHeight.
  // Dépend aussi de activeSection : le textarea n'existe dans le DOM que
  // lorsque l'onglet Description est actif, donc un contenu déjà présent
  // (annonce existante) ne serait jamais mesuré avant la première frappe sans
  // ce déclencheur supplémentaire à l'ouverture de l'onglet.
  useEffect(() => {
    const el = descFrTextareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, [form.description, activeSection]);

  useEffect(() => {
    const el = descEnTextareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, [form.description_en, activeSection]);

  // Hauteur minimale du champ Description = hauteur réelle d'un texte
  // d'environ DESC_MIN caractères à la largeur actuelle du champ (mesurée via
  // un textarea miroir invisible), pas un nombre de pixels arbitraire.
  // Réévalué automatiquement si la largeur change (sidebar, mobile...).
  useEffect(() => {
    const el = descMeasureRef.current;
    if (!el) return;
    const measure = () => setDescMinHeightPx(el.scrollHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // Accepte une section explicite (au lieu de toujours lire activeSection) —
  // nécessaire pour les flush déclenchés par useAutosave au moment où l'hôte
  // vient de changer de section : à cet instant, activeSection a déjà
  // basculé vers la nouvelle section, donc s'y fier sauvegarderait les
  // mauvais champs. Retourne true/false pour permettre d'attendre le
  // résultat avant de publier (voir flushBeforePublish).
  const handleSaveSection = async (sectionId: SectionId = activeSection): Promise<boolean> => {
    const fields = SECTION_FIELDS[sectionId];
    if (!fields.length) return true;

    // Le CITQ est facultatif (décision de Simon, 2026-11-06) : vide = accepté, mais un numéro commencé doit avoir 6 chiffres.
    if (sectionId === "infos" && form.citq_number.length > 0 && form.citq_number.length !== 6) {
      setSaveError(tEdit("citqError"));
      return false;
    }
    if (sectionId === "infos" && form.cleaning_fee_included === false && !(form.cleaning_fee_amount && form.cleaning_fee_amount > 0)) {
      setSaveError(tEdit("cleaningFeeAmountError"));
      return false;
    }
    if (
      sectionId === "infos" &&
      (form.min_nights < 1 || form.min_nights > 365 ||
        (form.max_nights !== null && (form.max_nights < 1 || form.max_nights > 365 || form.max_nights < form.min_nights)))
    ) {
      setSaveError(tEdit("nightsError"));
      return false;
    }

    setSaving(true);
    setSaveError("");

    const payload: Record<string, unknown> = {};
    for (const field of fields) {
      payload[field] = form[field];
    }
    // Détails des chiens jamais conservés quand les chiens ne sont pas
    // acceptés, et montant jamais gardé quand c'est gratuit.
    if (sectionId === "infos") {
      if (!form.dogs_allowed) {
        payload.dogs_max = null;
        payload.dogs_size_limit = null;
        payload.dogs_fee_type = null;
        payload.dogs_fee_amount = null;
      } else if (form.dogs_fee_type === "free") {
        payload.dogs_fee_amount = null;
      } else if (form.dogs_fee_type && !(form.dogs_fee_amount && form.dogs_fee_amount > 0)) {
        // Frais choisis sans montant : rien d'à moitié enregistré (les détails des chiens sont facultatifs)
        payload.dogs_fee_type = null;
        payload.dogs_fee_amount = null;
      }
      if (!form.citq_number) payload.citq_number = null;
      if (!form.reduced_mobility) payload.accessibility_features = [];
      // Montant du ménage jamais gardé quand il est inclus (ou non précisé)
      if (form.cleaning_fee_included !== false) payload.cleaning_fee_amount = null;
    }

    const { error } = await supabase
      .from("listings")
      .update(payload)
      .eq("id", listingId)
      .eq("host_id", userId);

    setSaving(false);
    if (error) {
      setSaveError(tEdit("saveError"));
      return false;
    }
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2500);
    setSavedDescription(null);
    return true;
  };

  // Suit la sauvegarde la plus récente (manuelle, autosave, ou flush au
  // changement de section) pour que la publication puisse l'attendre.
  const lastSaveRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const triggerSave = (sectionId: SectionId) => {
    const promise = handleSaveSection(sectionId);
    lastSaveRef.current = promise;
    return promise;
  };

  const handlePublish = async () => {
    setPublishLoading(true);
    setPublishError("");
    const res = await fetch(`/api/listings/${listingId}/publish`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json();
      setPublishError(data.error ?? tEdit("activateError"));
      setPublishLoading(false);
      return;
    }
    setIsPublished(true);
    setPublishLoading(false);
    setJustPublished(true);
    trackEvent("listing_publish", { offer: "gratuite", listing_id: listingId });
    setActiveSection(BOOSTS_ENABLED ? "vedette" : "publier");
    // Met à jour l'en-tête de la page (pastille « En ligne ») sans perdre l'état du formulaire.
    router.refresh();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAdminPublish = async () => {
    setPublishLoading(true);
    setPublishError("");
    const res = await fetch(`/api/admin/listings/${listingId}/publish`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setPublishError(data.error ?? tEdit("activateError"));
      setPublishLoading(false);
      return;
    }
    setIsPublished(true);
    setLocalImportStatus("published");
    setPublishLoading(false);
    router.push("/admin/imports?published=1");
  };

  const handleTitleChange = (value: string) => {
    if (value.length > TITLE_MAX) {
      set("title", value.slice(0, TITLE_MAX));
      if (titleLimitTimer.current) clearTimeout(titleLimitTimer.current);
      setTitleAtLimit(true);
      titleLimitTimer.current = setTimeout(() => setTitleAtLimit(false), 1500);
    } else {
      set("title", value);
    }
  };

  const handleDescriptionChange = (value: string) => {
    if (value.length > DESC_MAX) {
      set("description", value.slice(0, DESC_MAX));
      if (descLimitTimer.current) clearTimeout(descLimitTimer.current);
      setDescAtLimit(true);
      descLimitTimer.current = setTimeout(() => setDescAtLimit(false), 1500);
    } else {
      set("description", value);
    }
  };

  const contextScore = [
    form.region.trim().length > 0,
    form.capacity > 0,
    form.bedrooms > 0,
    form.amenities.length >= 3,
    form.nearby_activities.length > 0,
  ].filter(Boolean).length;

  const goToNextIncompleteSection = () => {
    const next = SECTIONS.find((s) => s.id !== "publier" && !s.isComplete(form));
    if (next) setActiveSection(next.id);
  };

  const handleGenerateTitles = async (force = false) => {
    if (!force && contextScore < 3) { setShowTitleContextWarning(true); return; }
    setShowTitleContextWarning(false);
    setTitleGenerating(true);
    setTitleGenError("");
    setTitleSuggestions([]);
    try {
      const res = await fetch("/api/ai/suggest-titles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_title: form.title, region: form.region, city: initialCity,
          capacity: form.capacity, bedrooms: form.bedrooms, amenities: getAmenityLabels(form.amenities, locale),
          nearby_activities: form.nearby_activities,
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) setTitleGenError(data.error ?? tEdit("aiError"));
      else setTitleSuggestions(data.suggestions ?? []);
    } catch { setTitleGenError(tEdit("aiError")); }
    setTitleGenerating(false);
  };

  const handleGenerateDescription = async (force = false) => {
    if (!force && contextScore < 3) { setShowDescContextWarning(true); return; }
    setShowDescContextWarning(false);
    setDescGenerating(true);
    setDescGenError("");
    const hadOriginal = form.description.trim().length > 0;
    try {
      const res = await fetch("/api/ai/generate-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title, region: form.region, city: initialCity,
          capacity: form.capacity, bedrooms: form.bedrooms, bathrooms: form.bathrooms,
          amenities: getAmenityLabels(form.amenities, locale), nearby_activities: form.nearby_activities,
          price_low: form.price_low, price_on_request: form.price_on_request,
          current_description: hadOriginal ? form.description : undefined,
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDescGenError(data.error ?? tEdit("aiError"));
      } else {
        if (hadOriginal) setSavedDescription(form.description);
        handleDescriptionChange(data.description ?? "");
      }
    } catch { setDescGenError(tEdit("aiError")); }
    setDescGenerating(false);
  };

  const hasSaveButton = SECTION_FIELDS[activeSection].length > 0;
  // Le français doit atteindre le minimum avant de pouvoir enregistrer ou
  // publier — l'anglais reste facultatif (traduit automatiquement à la
  // publication s'il est vide), jamais bloquant ici.
  const descBelowMin = activeSection === "description" && form.description.trim().length < DESC_MIN;

  // Sauvegarde automatique — réutilise exactement handleSaveSection (même
  // validation, même écriture Supabase), déclenchée ~1,75 s après la
  // dernière modification d'un champ de la section active. La section Photos
  // en est exclue : elle a déjà sa propre sauvegarde continue à l'intérieur
  // de PhotoUpload.tsx (légendes, ordre, ajout/suppression) — ajouter ce
  // déclencheur par-dessus créerait un doublon, jamais un filet de sécurité
  // supplémentaire utile.
  const autosaveEnabled = hasSaveButton && activeSection !== "photos";
  const autosaveTrigger = JSON.stringify(SECTION_FIELDS[activeSection].map((field) => form[field]));
  const { pending: autosavePending } = useAutosave(
    activeSection,
    autosaveTrigger,
    (sectionId) => { void triggerSave(sectionId as SectionId); },
    { enabled: autosaveEnabled }
  );

  // Force le flush d'une sauvegarde en attente et attend sa confirmation —
  // appelé juste avant de publier, pour ne jamais publier une fiche avec des
  // changements pas encore en base. N'appelle jamais elle-même une nouvelle
  // sauvegarde : elle attend simplement la plus récente déjà déclenchée
  // (clic manuel, autosave, ou flush de changement de section ci-dessus).
  const flushBeforePublish = async (): Promise<boolean> => {
    return await lastSaveRef.current;
  };

  // Point d'entrée commun pour les 3 déclencheurs de publication
  // (handlePublish, handleAdminPublish) — n'y
  // touche pas lui-même, se contente d'attendre la confirmation du flush
  // juste avant de les appeler.
  const runPublishAction = async (action: () => Promise<void>) => {
    setPublishLoading(true);
    setPublishError("");
    const flushed = await flushBeforePublish();
    if (!flushed) {
      setPublishLoading(false);
      setPublishError(tEdit("flushBeforePublishError"));
      return;
    }
    await action();
  };

  // Garde-fou de sortie : une sauvegarde en attente, en cours, ou échouée
  // signifie que des changements ne sont pas encore confirmés en base —
  // avertit avant de fermer l'onglet ou de naviguer ailleurs.
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (autosavePending || saving || saveError) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [autosavePending, saving, saveError]);

  // Changement de section (menu, Précédent/Suivant) : la sauvegarde en
  // attente de la section quittée est vidée par useAutosave ; on remonte en
  // haut pour que la nouvelle section commence à son titre.
  const goToSection = (id: SectionId) => {
    setActiveSection(id);
    setSaveError("");
    setJustSaved(false);
  };
  // Nouvelle section affichée → retour en haut, instantané et APRÈS le rendu :
  // un scrollTo « smooth » lancé avant le changement de contenu était
  // interrompu sur iPhone (la page restait au milieu de la section suivante).
  const sectionChangedRef = useRef(false);
  useEffect(() => {
    if (!sectionChangedRef.current) { sectionChangedRef.current = true; return; }
    (document.activeElement as HTMLElement | null)?.blur?.();
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [activeSection]);
  const sectionIndex = SECTIONS.findIndex((s) => s.id === activeSection);
  const prevSection = sectionIndex > 0 ? SECTIONS[sectionIndex - 1] : null;
  const nextSection = sectionIndex >= 0 && sectionIndex < SECTIONS.length - 1 ? SECTIONS[sectionIndex + 1] : null;

  const getSectionLabel = (id: string): string => {
    const map: Partial<Record<string, string>> = {
      photos:       t("sections.photos"),
      titre:        t("sections.title"),
      description:  t("sections.description"),
      capacite:     t("sections.capacity"),
      chambres:     t("sections.rooms"),
      equipements:  t("sections.amenities"),
      proximite:    t("sections.nearby"),
      tarifs:       t("sections.pricing"),
      calendrier:   t("sections.calendar"),
      localisation: t("sections.location"),
      infos:        t("sections.general"),
      lienPersonnalise: t("sections.customSlug"),
      promotions:   t("sections.promotions"),
      analyse:      t("sections.analysis"),
    };
    return map[id] ?? id;
  };

  // Mobile et tablette : « Suivant » dans la barre collée en bas, nom de la
  // section suivante en petit dessous (« Suivant : Infos générales » ne tient
  // pas sur une ligne à côté d'Enregistrer).
  const mobileNextButton = nextSection ? (
    <button
      type="button"
      onClick={() => goToSection(nextSection.id)}
      className="lg:hidden ml-auto min-w-0 min-h-[44px] pl-5 pr-4 py-1 rounded-full border border-primary text-primary bg-white hover:bg-primary/5 transition-colors flex items-center gap-1.5"
    >
      {/* Nom de section trop long (« Nombre de voyageurs ») : coupé avec « … » */}
      <span className="min-w-0 flex flex-col items-end leading-tight">
        <span className="text-sm font-semibold">{tEdit("nextShort")}</span>
        <span className="max-w-full truncate text-xs text-primary/80">{getSectionLabel(nextSection.id)}</span>
      </span>
      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
    </button>
  ) : null;

  const safeImportSourceUrl = safeHttpUrl(importSourceUrl);

  return (
    <>
    {previewOpen && (
      <PreviewModal listingId={listingId} onClose={() => setPreviewOpen(false)} />
    )}
    {deleteModalOpen && (
      <DeleteListingModal
        listingId={listingId}
        listingTitle={form.title}
        onClose={() => setDeleteModalOpen(false)}
        onDeleted={() => router.push(localePath("/dashboard/listings?deleted=1", locale))}
      />
    )}
    {isAdminReview && localImportStatus === "pending_review" && safeImportSourceUrl && (
      <div className="border-l-[3px] border-moss-500 bg-[#f5f6ec] rounded-r-xl px-4 py-3 mb-6">
        <p className="text-sm text-charcoal-700">
          {locale === "en" ? "Listing imported from Airbnb —" : "Annonce importée depuis Airbnb —"}{" "}
          <a
            href={safeImportSourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary hover:text-primary-700 hover:underline transition-colors"
          >
            {locale === "en" ? "view the original listing ↗" : "voir l'annonce originale ↗"}
          </a>
        </p>
      </div>
    )}
    <div className="flex flex-col lg:flex-row gap-6 lg:items-stretch">

      {/* ── Left nav ────────────────────────────────────────────────────── */}
      <aside className="w-full lg:w-56 shrink-0 max-lg:sticky max-lg:top-[81px] max-lg:z-30 max-lg:-mx-4 max-lg:px-4 sm:max-lg:-mx-6 sm:max-lg:px-6 max-lg:py-2 max-lg:bg-charcoal-50/95 max-lg:backdrop-blur-md">

        {/* Mobile: section select (reste visible en haut pendant le défilement) */}
        {sectionIndex >= 0 && (
          <p className="lg:hidden text-xs font-medium text-charcoal-500 mb-1.5 px-1">
            {tEdit("stepOf", { current: sectionIndex + 1, total: SECTIONS.length })}
          </p>
        )}
        <div className="lg:hidden relative">
          <select
            value={activeSection}
            onChange={(e) => goToSection(e.target.value as SectionId)}
            className="w-full min-h-[44px] border border-primary rounded-full text-primary px-4 py-2.5 pr-8 text-base font-medium bg-white appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {SECTIONS.map((s) => {
              let suffix = "";
              if (s.id === "analyse") {
                if (sidebarScore !== null) suffix = ` — ${sidebarScore}`;
              } else if (INDICATOR_SECTION_IDS.has(s.id)) {
                suffix = indicatorValid[s.id] ? " ✓" : " ●";
              }
              return (
                <option key={s.id} value={s.id}>{getSectionLabel(s.id)}{suffix}</option>
              );
            })}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
            <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* Desktop: vertical list */}
        <div className="hidden lg:flex flex-col gap-1">
          {SECTIONS.map((s) => {
            const active = activeSection === s.id;
            let indicator: React.ReactNode = null;
            if (s.id === "analyse") {
              if (sidebarScore !== null) {
                const { color } = getScoreLevel(sidebarScore);
                indicator = (
                  <span className="text-xs font-semibold shrink-0 tabular-nums" style={{ color }}>
                    {sidebarScore}
                  </span>
                );
              }
            } else if (INDICATOR_SECTION_IDS.has(s.id)) {
              const valid = indicatorValid[s.id];
              indicator = valid
                ? <span className="text-success-500 text-xs shrink-0">✓</span>
                : <span className="w-2 h-2 rounded-full bg-error-500 shrink-0 inline-block" />;
            }
            return (
              <button
                key={s.id}
                onClick={() => { setActiveSection(s.id); setSaveError(""); setJustSaved(false); }}
                className={[
                  "flex items-center justify-between gap-3 py-2.5 text-sm text-left transition-colors",
                  active
                    ? "pl-3 border-l-[3px] border-moss-500 font-semibold text-moss-500"
                    : "pl-4 font-medium text-charcoal-600 hover:text-charcoal-800",
                ].join(" ")}
              >
                <span>{getSectionLabel(s.id)}</span>
                {indicator}
              </button>
            );
          })}

          {/* Bottom actions */}
          <div className="mt-4 pt-4 border-t border-[#ebebeb] space-y-2">
            {isPublished ? (
              <button
                onClick={() => { setActiveSection("publier"); setSaveError(""); setJustSaved(false); }}
                className="w-full py-2.5 rounded-full text-sm font-semibold border border-[#ebebeb] text-charcoal-600 bg-white hover:bg-charcoal-50 transition-colors flex items-center justify-center gap-1.5"
              >
                {tEdit("publishedButton")} <span className="text-success-600">✓</span>
              </button>
            ) : (
              <button
                onClick={() => { setActiveSection("publier"); setSaveError(""); setJustSaved(false); }}
                className="w-full py-2.5 rounded-full text-sm font-semibold bg-action text-white hover:bg-action-hover transition-colors flex items-center justify-center"
              >
                {tEdit("publishButton")}
              </button>
            )}
            {BOOSTS_ENABLED && (
            <div>
              <button
                type="button"
                onClick={() => { setActiveSection("vedette"); setSaveError(""); setJustSaved(false); }}
                disabled={!isPublished}
                className={`w-full py-2.5 rounded-full text-sm font-semibold border transition-colors flex items-center justify-center ${isPublished ? "border-moss-500 text-moss-500 bg-white hover:bg-moss-500/5" : "border-[#ebebeb] text-charcoal-300 bg-charcoal-50 cursor-not-allowed"}`}
              >
                {tEdit("boostButton")}
              </button>
              {!isPublished && (
                <p className="text-xs text-charcoal-400 text-center mt-1.5">
                  {tEdit("boostDisabled")}
                </p>
              )}
            </div>
            )}
            {/* pt-4 seul (pas de mt) : le conteneur parent applique déjà
                space-y-2, dont la marge de séparation entre enfants a une
                spécificité CSS plus forte qu'un mt-* posé ici et l'écraserait. */}
            <div className="pt-4 border-t border-[#ebebeb] space-y-2">
              <button
                onClick={() => setPreviewOpen(true)}
                disabled={!canPreview}
                title={!canPreview ? tEdit("previewDisabledTitle") : undefined}
                className={`w-full py-2.5 rounded-full text-sm font-semibold border transition-colors flex items-center justify-center ${canPreview ? "border-primary text-primary bg-white hover:bg-primary/5" : "border-[#ebebeb] text-charcoal-300 bg-charcoal-50 cursor-not-allowed"}`}
              >
                {tEdit("previewButton")}
              </button>
              <button
                onClick={() => setDeleteModalOpen(true)}
                className="w-full text-xs text-charcoal-400 hover:text-charcoal-600 transition-colors py-1"
              >
                {tEdit("deleteButton")}
              </button>
            </div>
          </div>
        </div>

      </aside>

      {/* ── Content area ────────────────────────────────────────────────── */}
      <div className="flex-1 min-w-0">
        <div className="bg-white rounded-2xl border border-[#ebebeb] p-4 sm:p-6 lg:h-full">

          {/* Miroir invisible (Description) — toujours monté, indépendamment de
              l'onglet actif, pour mesurer la largeur réelle dès le chargement
              du formulaire plutôt qu'à la première visite de l'onglet. */}
          <div aria-hidden="true" className="h-0 overflow-hidden">
            <textarea
              ref={descMeasureRef}
              readOnly
              tabIndex={-1}
              rows={1}
              value={DESC_MIN_HEIGHT_SAMPLE}
              className={`${inputCls} resize-none`}
            />
          </div>

          {/* Section: Photos */}
          {activeSection === "photos" && (
            <SectionShell title={t("sections.photos")}>
              <PhotoUpload
                photos={form.photos}
                userId={userId}
                listingId={listingId}
                onChange={(photos) => set("photos", photos)}
              />
            </SectionShell>
          )}

          {/* Section: Titre */}
          {activeSection === "titre" && (
            <SectionShell title={t("sections.title")}>
              <p className="text-sm text-charcoal-400 -mt-3 mb-4">{tEdit("titleMaxChars", { count: TITLE_MAX })}</p>

              {(() => {
                const titleFrBlock = (
                  <>
                    <div ref={titleSuggestionsRef} className="relative flex items-center justify-between gap-4 mb-1.5">
                      <label className="text-sm font-medium text-charcoal-700">
                        {tEdit("titleLabelFr")} <Req />
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleGenerateTitles()}
                        disabled={titleGenerating}
                        className={HELPER_BUTTON_CLASSNAME}
                      >
                        {titleGenerating ? (
                          <svg className="w-4 h-4 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                          </svg>
                        )}
                        {titleGenerating ? tEdit("aiGenerating") : tEdit("aiGenerate")}
                      </button>

                      {titleSuggestions.length > 0 && (
                        <div className="absolute right-0 top-full mt-2 w-72 max-w-[90vw] bg-white rounded-xl shadow-lg border border-[#ebebeb] z-20 p-3 space-y-2">
                          <p className="text-xs font-medium text-charcoal-400">{tEdit("titleClickToUse")}</p>
                          <div className="flex flex-col gap-2">
                            {titleSuggestions.map((s, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => {
                                  handleTitleChange(s);
                                  setTitleSuggestions([]);
                                }}
                                className="text-left text-sm px-3 py-2 rounded-xl border border-[#ebebeb] hover:border-primary hover:bg-primary/5 text-charcoal-700 transition-colors"
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    <input
                      type="text"
                      value={form.title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      className={inputCls}
                      placeholder={tEdit("titlePlaceholder")}
                      spellCheck
                      lang="fr-CA"
                    />
                    <p className={`text-xs tabular-nums mt-1 text-right transition-colors duration-200 ${titleAtLimit ? "text-error-500" : "text-charcoal-400"}`}>
                      {form.title.length}/{TITLE_MAX}
                    </p>

                    {showTitleContextWarning && !titleGenerating && (
                      <div className="mt-3 bg-warning-50 border border-warning-200 rounded-xl px-4 py-3">
                        <p className="text-sm text-warning-800 mb-3">{tEdit("aiContextWarning")}</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void handleGenerateTitles(true)}
                            className="text-xs font-medium text-warning-700 border border-warning-300 bg-white rounded-full px-3 py-1.5 hover:bg-warning-50 transition-colors"
                          >
                            {tEdit("aiGenerateAnyway")}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setShowTitleContextWarning(false); goToNextIncompleteSection(); }}
                            className="text-xs font-medium text-white bg-warning-600 rounded-full px-3 py-1.5 hover:bg-warning-700 transition-colors"
                          >
                            {tEdit("continueForm")}
                          </button>
                        </div>
                      </div>
                    )}

                    {titleGenError && <p className="mt-2 text-xs text-error-500">{titleGenError}</p>}
                  </>
                );

                const titleEnBlock = (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 mb-1.5">
                      <label className="text-sm font-medium text-charcoal-700">{tEdit("titleLabelEn")}</label>
                      <TranslateButton
                        sourceText={form.title}
                        sourceLang="fr"
                        targetLang="en"
                        fieldType="title"
                        variant="text"
                        label={tEdit("translateFromFrench")}
                        errorMessage={tEdit("translateTitleError")}
                        disabled={!form.title.trim()}
                        onTranslated={(en) => set("title_en", en.slice(0, TITLE_MAX))}
                      />
                    </div>
                    <p className="text-xs text-charcoal-400 mt-1 mb-2">
                      {form.title.trim() ? tEdit("titleEnHelperNote") : tEdit("translateDisabledReason")}
                    </p>
                    <input
                      type="text"
                      value={form.title_en}
                      onChange={(e) => set("title_en", e.target.value.slice(0, TITLE_MAX))}
                      className={inputCls}
                      placeholder={tEdit("titleEnPlaceholder")}
                      spellCheck
                      lang="en-CA"
                    />
                    <p className="text-xs tabular-nums mt-1 text-right text-charcoal-400">
                      {form.title_en.length}/{TITLE_MAX}
                    </p>
                  </>
                );

                const orderedTitleBlocks = locale === "en"
                  ? [titleEnBlock, titleFrBlock]
                  : [titleFrBlock, titleEnBlock];

                return orderedTitleBlocks.map((block, i) => (
                  <div key={i} className={i > 0 ? "mt-4" : undefined}>
                    {block}
                  </div>
                ));
              })()}

              <RequiredNote tEdit={tEdit} />
            </SectionShell>
          )}

          {/* Section: Description */}
          {activeSection === "description" && (
            <SectionShell title={t("sections.description")}>
              <p className="text-sm text-charcoal-400 -mt-3 mb-4">{tEdit("descMaxChars", { count: DESC_MAX })}</p>

              {(() => {
                const descFrBlock = (
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-1.5">
                      <label className="text-sm font-medium text-charcoal-700">
                        {tEdit("descLabelFr")} <Req />
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleGenerateDescription()}
                        disabled={descGenerating}
                        className={HELPER_BUTTON_CLASSNAME}
                      >
                        {descGenerating ? (
                          <svg className="w-4 h-4 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                          </svg>
                        )}
                        {descGenerating ? tEdit("aiGenerating") : form.description.trim() ? tEdit("aiOptimize") : tEdit("aiGenerate")}
                      </button>
                    </div>
                    <textarea
                      ref={descFrTextareaRef}
                      value={form.description}
                      onChange={(e) => {
                        if (savedDescription !== null) setSavedDescription(null);
                        handleDescriptionChange(e.target.value);
                      }}
                      className={`${inputCls} resize-none overflow-hidden`}
                      style={descMinHeightPx ? { minHeight: `${descMinHeightPx}px` } : undefined}
                      rows={1}
                      placeholder={tEdit("descPlaceholder")}
                      spellCheck
                      lang="fr-CA"
                    />
                    <p className={`text-xs tabular-nums mt-1 text-right transition-colors duration-200 ${descAtLimit || form.description.trim().length < DESC_MIN ? "text-error-500" : "text-charcoal-400"}`}>
                      {tEdit("descCounter", { count: form.description.length, max: DESC_MAX, min: DESC_MIN })}
                    </p>
                    <LinkInTextWarning text={form.description} kind="description" />

                    {showDescContextWarning && !descGenerating && (
                      <div className="mt-3 bg-warning-50 border border-warning-200 rounded-xl px-4 py-3">
                        <p className="text-sm text-warning-800 mb-3">{tEdit("aiContextWarning")}</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void handleGenerateDescription(true)}
                            className="text-xs font-medium text-warning-700 border border-warning-300 bg-white rounded-full px-3 py-1.5 hover:bg-warning-50 transition-colors"
                          >
                            {tEdit("aiGenerateAnyway")}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setShowDescContextWarning(false); goToNextIncompleteSection(); }}
                            className="text-xs font-medium text-white bg-warning-600 rounded-full px-3 py-1.5 hover:bg-warning-700 transition-colors"
                          >
                            {tEdit("continueForm")}
                          </button>
                        </div>
                      </div>
                    )}

                    {descGenError && <p className="mt-2 text-xs text-error-500">{descGenError}</p>}

                    {savedDescription !== null && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => { handleDescriptionChange(savedDescription); setSavedDescription(null); }}
                          className="text-sm text-charcoal-500 border border-[#ebebeb] bg-charcoal-50 hover:bg-charcoal-100 rounded-full px-4 py-2 transition-colors"
                        >
                          {tEdit("descRestore")}
                        </button>
                      </div>
                    )}
                  </div>
                );

                const descEnBlock = (
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-1.5">
                      <label className="text-sm font-medium text-charcoal-700">{tEdit("descLabelEn")}</label>
                      <TranslateButton
                        sourceText={form.description}
                        sourceLang="fr"
                        targetLang="en"
                        fieldType="description"
                        variant="text"
                        label={tEdit("translateFromFrench")}
                        disabled={!form.description.trim()}
                        onTranslated={(en) => set("description_en", en)}
                      />
                    </div>
                    <textarea
                      ref={descEnTextareaRef}
                      value={form.description_en}
                      onChange={(e) => set("description_en", e.target.value.slice(0, DESC_MAX))}
                      className={`${inputCls} resize-none overflow-hidden`}
                      style={descMinHeightPx ? { minHeight: `${descMinHeightPx}px` } : undefined}
                      rows={1}
                      placeholder={tEdit("descEnPlaceholder")}
                      spellCheck
                      lang="en-CA"
                    />
                    <p className={`text-xs tabular-nums mt-1 text-right transition-colors duration-200 ${form.description_en.trim().length > 0 && form.description_en.trim().length < DESC_MIN ? "text-error-500" : "text-charcoal-400"}`}>
                      {tEdit("descCounter", { count: form.description_en.length, max: DESC_MAX, min: DESC_MIN })}
                    </p>
                    <LinkInTextWarning text={form.description_en} kind="description" />
                  </div>
                );

                const orderedDescBlocks = locale === "en"
                  ? [descEnBlock, descFrBlock]
                  : [descFrBlock, descEnBlock];

                return orderedDescBlocks.map((block, i) => (
                  <div key={i} className={i > 0 ? "mt-4" : undefined}>
                    {block}
                  </div>
                ));
              })()}

              <RequiredNote tEdit={tEdit} />
            </SectionShell>
          )}

          {/* Section: Capacité */}
          {activeSection === "capacite" && (
            <SectionShell title={t("sections.capacity")}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {/* Voyageurs */}
                <div>
                  <Label>{tEdit("capacityLabel")} <Req /></Label>
                  <div className="flex items-center gap-3 mt-2">
                    <button
                      type="button"
                      onClick={() => set("capacity", Math.max(1, form.capacity - 1))}
                      disabled={form.capacity <= 1}
                      className="w-9 h-9 rounded-full border border-[#ebebeb] flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg>
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={String(form.capacity)}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^0-9]/g, "");
                        if (raw === "") return;
                        const v = parseInt(raw);
                        if (!isNaN(v)) set("capacity", Math.min(100, Math.max(1, v)));
                      }}
                      onBlur={() => { if (form.capacity < 1) set("capacity", 1); }}
                      className="w-20 text-center text-base font-semibold text-charcoal-800 border border-[#ebebeb] rounded-xl py-2 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
                    />
                    <button
                      type="button"
                      onClick={() => set("capacity", Math.min(100, form.capacity + 1))}
                      disabled={form.capacity >= 100}
                      className="w-9 h-9 rounded-full border border-[#ebebeb] flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                    </button>
                  </div>
                </div>
                {/* Chambres */}
                <div>
                  <Label>{tEdit("bedroomsLabel")} <Req /></Label>
                  <div className="flex items-center gap-3 mt-2">
                    <button
                      type="button"
                      onClick={() => set("bedrooms", Math.max(1, form.bedrooms - 1))}
                      disabled={form.bedrooms <= 1}
                      className="w-9 h-9 rounded-full border border-[#ebebeb] flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg>
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={String(form.bedrooms)}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^0-9]/g, "");
                        if (raw === "") return;
                        const v = parseInt(raw);
                        if (!isNaN(v)) set("bedrooms", Math.min(40, Math.max(1, v)));
                      }}
                      onBlur={() => { if (form.bedrooms < 1) set("bedrooms", 1); }}
                      className="w-14 text-center text-base font-semibold text-charcoal-800 border border-[#ebebeb] rounded-xl py-2 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
                    />
                    <button
                      type="button"
                      onClick={() => set("bedrooms", Math.min(40, form.bedrooms + 1))}
                      disabled={form.bedrooms >= 40}
                      className="w-9 h-9 rounded-full border border-[#ebebeb] flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                    </button>
                  </div>
                </div>
                {/* Salles de bain */}
                <div>
                  <Label>{tEdit("bathroomsLabel")}</Label>
                  <div className="flex items-center gap-3 mt-2">
                    <button
                      type="button"
                      onClick={() => set("bathrooms", Math.max(0, form.bathrooms - 1))}
                      disabled={form.bathrooms <= 0}
                      className="w-9 h-9 rounded-full border border-[#ebebeb] flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg>
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={String(form.bathrooms)}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^0-9]/g, "");
                        if (raw === "") return;
                        const v = parseInt(raw);
                        if (!isNaN(v)) set("bathrooms", Math.min(40, Math.max(0, v)));
                      }}
                                            className="w-14 text-center text-base font-semibold text-charcoal-800 border border-[#ebebeb] rounded-xl py-2 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
                    />
                    <button
                      type="button"
                      onClick={() => set("bathrooms", Math.min(40, form.bathrooms + 1))}
                      disabled={form.bathrooms >= 40}
                      className="w-9 h-9 rounded-full border border-[#ebebeb] flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                    </button>
                  </div>
                </div>
              </div>
              <RequiredNote tEdit={tEdit} />
            </SectionShell>
          )}

          {/* Section: Chambres */}
          {activeSection === "chambres" && (
            <SectionShell title={t("sections.rooms")}>
              <p className="text-sm font-medium text-charcoal-700 -mt-3 mb-5">
                {tEdit("roomsAtLeastOne")} <Req />
              </p>
              <RoomsSection userId={userId} listingId={listingId} listingPhotos={form.photos} bedroomCount={form.bedrooms} />
            </SectionShell>
          )}

          {/* Section: Équipements */}
          {activeSection === "equipements" && (
            <SectionShell title={t("sections.amenities")}>
              <p className="text-sm font-medium text-charcoal-700 -mt-3 mb-4">
                {tEdit("amenitiesAtLeast")} <Req />
              </p>
              {form.amenities.some((a) => (a.id === "wifi" || a.id === "espace-travail")) &&
                !form.amenities.some((a) => a.id === "wifi" && typeof a.details?.descente === "number" && a.details.descente > 0) && (
                <p className="mb-4 rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning-800">{tEdit("teleDetailsReminder")}</p>
              )}
              {form.amenities.some((a) => a.id === "borne-recharge-vr" && !(a.details && (a.details.niveau || a.details.connecteur || a.details.recharge))) && (
                <p className="mb-4 rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning-800">{tEdit("evDetailsReminder")}</p>
              )}
              <AmenitiesPicker
                selected={form.amenities}
                onChange={(amenities) => set("amenities", amenities)}
              />
              <RequiredNote tEdit={tEdit} />
            </SectionShell>
          )}

          {/* Section: À proximité */}
          {activeSection === "proximite" && (
            <SectionShell title={t("sections.nearby")}>
              <p className="text-sm text-charcoal-400 mb-5">{tEdit("nearbyWithin30")}</p>
              <NearbyActivitiesPicker
                selected={form.nearby_activities}
                onChange={(activities) => set("nearby_activities", activities)}
              />
            </SectionShell>
          )}

          {/* Section: Calendrier */}
          {activeSection === "calendrier" && (
            <SectionShell title={t("sections.calendar")}>
              <div className="flex flex-col sm:flex-row gap-2 mb-6 -mt-1">
                <button
                  type="button"
                  onClick={() => setCalendarMode("manual")}
                  className={`sm:flex-1 py-2.5 px-4 rounded-full text-sm font-semibold transition-colors ${
                    calendarMode === "manual"
                      ? "bg-action text-white"
                      : "border border-[#ebebeb] text-charcoal-600 hover:border-charcoal-400"
                  }`}
                >
                  {tEdit("calendarManual")}
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarMode("ical")}
                  className={`sm:flex-1 py-2.5 px-4 rounded-full text-sm font-semibold transition-colors ${
                    calendarMode === "ical"
                      ? "bg-action text-white"
                      : "border border-[#ebebeb] text-charcoal-600 hover:border-charcoal-400"
                  }`}
                >
                  {tEdit("calendarIcal")}
                </button>
              </div>

              {showCalendarWarning && (
                <div className="mb-5 flex items-start gap-2.5 bg-warning-50 border border-warning-200 rounded-xl px-4 py-3">
                  <svg className="w-4 h-4 text-warning-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                  </svg>
                  <p className="text-sm text-warning-800">
                    {tEdit("calendarSwitchWarning")}
                  </p>
                </div>
              )}

              <div className="space-y-8">
                {calendarMode === "manual" ? (
                  linkedIcalUrl ? (
                    <>
                      <div className="rounded-xl border border-[#ebebeb] bg-charcoal-50 px-4 py-3 space-y-3">
                        <p className="text-sm text-charcoal-700">{tEdit("calendarIcalActive")}</p>
                        <UnlinkIcalButton onConfirm={unlinkIcal} />
                      </div>
                      <AvailabilityCalendar
                        key={`ical-ro-${calendarVersion}`}
                        listingId={listingId}
                        initialBlocked={blocked.filter((e) => e.source === "ical")}
                        readOnly
                      />
                    </>
                  ) : (
                    <AvailabilityCalendar
                      key={`manual-${calendarVersion}`}
                      listingId={listingId}
                      initialBlocked={blocked}
                      onSaved={(dates) =>
                        setBlocked((prev) => [
                          ...prev.filter((e) => e.source !== "manual"),
                          ...dates.map((date) => ({ date, source: "manual" as const })),
                        ])
                      }
                    />
                  )
                ) : (
                  <>
                    <ICalSync
                      listingId={listingId}
                      initialUrl={linkedIcalUrl}
                      initialLastSync={icalLastSync}
                      onLinked={setLinkedIcalUrl}
                      onSynced={refreshBlocked}
                      onUnlink={unlinkIcal}
                    />
                    {linkedIcalUrl ? (
                      <AvailabilityCalendar
                        key={`ical-${calendarVersion}`}
                        listingId={listingId}
                        initialBlocked={blocked.filter((e) => e.source === "ical")}
                        readOnly
                      />
                    ) : (
                      <p className="text-sm text-charcoal-400 text-center py-6">
                        {tEdit("calendarNoIcal")}
                      </p>
                    )}
                  </>
                )}
              </div>
            </SectionShell>
          )}

          {/* Section: Localisation */}
          {activeSection === "localisation" && (
            <SectionShell title={t("sections.location")}>
              <LocationSection
                listingId={listingId}
                userId={userId}
                initialAddress={form.address}
                initialCity={initialCity}
                initialRegion={form.region}
                initialLat={initialLat}
                initialLng={initialLng}
                onRegionChange={(r) => set("region", r)}
                onSaved={(hasPos, savedCity, savedRegion) => setLocationValid(hasPos && !locationProblem(savedCity, savedRegion))}
              />
            </SectionShell>
          )}

          {/* Section: Tarifs */}
          {activeSection === "tarifs" && (
            <SectionShell title={t("sections.pricing")}>
              <div className="flex flex-col gap-3 mb-6">

                {/* Card: Sur demande */}
                <div className={`rounded-xl border-2 transition-colors ${form.price_on_request ? "border-primary" : "border-[#ebebeb] hover:border-charcoal-300"}`}>
                  <button
                    type="button"
                    onClick={() => set("price_on_request", true)}
                    className={`w-full text-left p-4 rounded-xl transition-colors ${form.price_on_request ? "bg-primary/5 rounded-b-none" : "bg-white"}`}
                  >
                    <svg className="w-5 h-5 text-charcoal-500 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                    </svg>
                    <p className="font-semibold text-base text-charcoal-800">{tEdit("pricingRequestTitle")}</p>
                    <p className="text-sm text-charcoal-500 mt-0.5 leading-snug">{tEdit("pricingRequestDesc")}</p>
                  </button>
                  {form.price_on_request && (
                    <div className="border-t border-[#e8ead8] px-4 pb-5 pt-4 rounded-b-xl bg-[#f5f6ec]">
                      <p className="text-base text-charcoal-600 leading-relaxed">
                        {tEdit("pricingRequestDisplay")}
                      </p>
                    </div>
                  )}
                </div>

                {/* Card: À partir de */}
                <div className={`rounded-xl border-2 transition-colors ${!form.price_on_request ? "border-primary" : "border-[#ebebeb] hover:border-charcoal-300"}`}>
                  <button
                    type="button"
                    onClick={() => set("price_on_request", false)}
                    className={`w-full text-left p-4 rounded-xl transition-colors ${!form.price_on_request ? "bg-primary/5 rounded-b-none" : "bg-white"}`}
                  >
                    <svg className="w-5 h-5 text-charcoal-500 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="font-semibold text-base text-charcoal-800">{tEdit("pricingFromTitle")}</p>
                    <p className="text-sm text-charcoal-500 mt-0.5 leading-snug">{tEdit("pricingFromDesc")}</p>
                  </button>
                  {!form.price_on_request && (
                    <div className="border-t border-[#e8ead8] px-4 pb-5 pt-4 rounded-b-xl bg-[#f5f6ec]">
                      <Label>{tEdit("pricingFromLabel")} <Req /></Label>
                      <div className="flex items-center gap-2">
                        <div className="relative w-28">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-400 text-sm">$</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={5}
                            value={form.price_low || ""}
                            onChange={(e) => set("price_low", parseInt(e.target.value.replace(/\D/g, "").slice(0, 5)) || 0)}
                            className={`${inputCls} pl-7`}
                            placeholder="189"
                          />
                        </div>
                        <span className="text-sm text-charcoal-600">{tEdit("pricingFromPerNight")}</span>
                      </div>
                      <p className="text-sm text-charcoal-400 mt-3 leading-relaxed">
                        {tEdit("pricingFromNote")}
                      </p>
                      {form.price_low > 0 && (
                        <div className="mt-4 bg-white rounded-xl px-4 py-3 text-sm text-charcoal-600 border border-[#e8ead8]">
                          {tEdit("pricingPreviewLabel")}{" "}
                          <span className="font-semibold text-charcoal-800">{tEdit("pricingPreviewValue", { price: form.price_low })}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

              </div>
              <RequiredNote tEdit={tEdit} />
            </SectionShell>
          )}

          {/* Section: Infos générales */}
          {activeSection === "infos" && (
            <SectionShell title={t("sections.general")}>
              <div className="space-y-4">
                <InfoBlock title={tEdit("infoBlockArrival")}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{tEdit("checkinLabel")} <Req /></label>
                      <select
                        value={form.checkin_time}
                        onChange={(e) => set("checkin_time", e.target.value)}
                        className={inputCls}
                      >
                        {CHECKIN_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>{slot.replace(":", "h")}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{tEdit("checkoutLabel")} <Req /></label>
                      <select
                        value={form.checkout_time}
                        onChange={(e) => set("checkout_time", e.target.value)}
                        className={inputCls}
                      >
                        {CHECKOUT_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>{slot.replace(":", "h")}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{tEdit("checkinTypeLabel")} <Req /></label>
                    <CheckinTypeField value={form.checkin_type} onChange={(v) => set("checkin_type", v)} tEdit={tEdit} />
                  </div>
                </InfoBlock>

                <InfoBlock title={tEdit("infoBlockNights")}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-charcoal-700 mb-1.5" htmlFor="min-nights">{tEdit("minNightsLabel")}</label>
                      <input
                        id="min-nights"
                        type="text"
                        inputMode="numeric"
                        value={form.min_nights || ""}
                        onChange={(e) => {
                          const n = parseInt(e.target.value.replace(/\D/g, "").slice(0, 3));
                          set("min_nights", Number.isFinite(n) ? Math.min(365, n) : 0);
                        }}
                        onBlur={() => { if (form.min_nights < 1) set("min_nights", 1); }}
                        className={`${inputCls} sm:max-w-[10rem]`}
                        placeholder="1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-charcoal-700 mb-1.5" htmlFor="max-nights">{tEdit("maxNightsLabel")}</label>
                      <input
                        id="max-nights"
                        type="text"
                        inputMode="numeric"
                        value={form.max_nights ?? ""}
                        onChange={(e) => {
                          const n = parseInt(e.target.value.replace(/\D/g, "").slice(0, 3));
                          set("max_nights", Number.isFinite(n) ? Math.min(365, n) : null);
                        }}
                        className={`${inputCls} sm:max-w-[10rem]`}
                        placeholder={tEdit("maxNightsPlaceholder")}
                      />
                    </div>
                  </div>
                  <p className="text-sm text-charcoal-400">{tEdit("nightsHint")}</p>
                </InfoBlock>

                <InfoBlock title={tEdit("infoBlockCleaning")}>
                  <SettingRow label={tEdit("cleaningFeeLabel")}>
                    <div className="flex rounded-xl border border-[#ebebeb] overflow-hidden text-sm w-fit">
                      <button type="button" onClick={() => set("cleaning_fee_included", false)}
                        className={`px-5 py-2 font-medium transition-colors ${form.cleaning_fee_included === false ? "bg-action text-white" : "text-charcoal-500 hover:bg-charcoal-50"}`}>
                        {tEdit("cleaningNotIncluded")}
                      </button>
                      <button type="button" onClick={() => set("cleaning_fee_included", true)}
                        className={`px-5 py-2 font-medium transition-colors ${form.cleaning_fee_included === true ? "bg-action text-white" : "text-charcoal-500 hover:bg-charcoal-50"}`}>
                        {tEdit("cleaningIncluded")}
                      </button>
                    </div>
                  </SettingRow>
                  {form.cleaning_fee_included === false && (
                    <div>
                      <label className="block text-sm font-medium text-charcoal-700 mb-1.5" htmlFor="cleaning-fee">{tEdit("cleaningFeeAmountLabel")} <Req /></label>
                      <div className="flex items-center gap-2">
                        <div className="relative w-28">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-400 text-sm">$</span>
                          <input
                            id="cleaning-fee"
                            type="text"
                            inputMode="numeric"
                            maxLength={5}
                            value={form.cleaning_fee_amount ?? ""}
                            onChange={(e) => set("cleaning_fee_amount", parseInt(e.target.value.replace(/\D/g, "").slice(0, 5)) || null)}
                            className={`${inputCls} pl-7`}
                            placeholder="75"
                          />
                        </div>
                        <span className="text-sm text-charcoal-600">{tEdit("cleaningFeePerStay")}</span>
                      </div>
                    </div>
                  )}
                </InfoBlock>

                <InfoBlock title={tEdit("infoBlockRules")}>
                  <SettingRow label={tEdit("minAgeLabel")}>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => set("min_age", Math.max(18, form.min_age - 1))}
                        disabled={form.min_age <= 18}
                        aria-label={tEdit("minAgeDecrease")}
                        className="w-9 h-9 rounded-full border border-[#ebebeb] flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg>
                      </button>
                      <span className="w-16 text-center text-sm font-semibold text-charcoal-800">{form.min_age} {tEdit("minAgeUnit")}</span>
                      <button
                        type="button"
                        onClick={() => set("min_age", Math.min(30, form.min_age + 1))}
                        disabled={form.min_age >= 30}
                        aria-label={tEdit("minAgeIncrease")}
                        className="w-9 h-9 rounded-full border border-[#ebebeb] flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                      </button>
                    </div>
                  </SettingRow>
                  <div className="border-t border-[#ebebeb]" />
                  <SettingRow label={tEdit("smokingLabel")}>
                    <ToggleField value={form.smoking_allowed} onChange={(v) => set("smoking_allowed", v)} tEdit={tEdit} />
                  </SettingRow>
                </InfoBlock>

                <InfoBlock id="chiens" title={tEdit("infoBlockDogs")}>
                  {/* Rappel : les voyageurs avec un chien filtrent sur le nombre, le poids et les frais */}
                  {form.dogs_allowed &&
                    !(
                      form.dogs_max &&
                      form.dogs_size_limit &&
                      (form.dogs_fee_type === "free" || ((form.dogs_fee_type === "per_night" || form.dogs_fee_type === "per_stay") && form.dogs_fee_amount))
                    ) && (
                      <p className="rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning-800">{tEdit("dogConditionsReminder")}</p>
                    )}
                  <SettingRow label={tEdit("dogsLabel")}>
                    <ToggleField
                      value={form.dogs_allowed}
                      onChange={(v) => setForm((prev) => ({ ...prev, dogs_allowed: v }))}
                      tEdit={tEdit}
                    />
                  </SettingRow>
                  {form.dogs_allowed && (
                    <DogPolicyFields
                      max={form.dogs_max}
                      sizeLimit={form.dogs_size_limit}
                      feeType={form.dogs_fee_type}
                      feeAmount={form.dogs_fee_amount}
                      onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
                      tEdit={tEdit}
                      locale={locale}
                    />
                  )}
                </InfoBlock>

                <InfoBlock id="accessibilite" title={tEdit("infoBlockAccessibility")}>
                  <SettingRow label={tEdit("reducedMobilityLabel")}>
                    <ToggleField value={form.reduced_mobility} onChange={(v) => set("reduced_mobility", v)} tEdit={tEdit} />
                  </SettingRow>
                  {form.reduced_mobility && (
                    <AccessibilityFields
                      value={form.accessibility_features}
                      onChange={(v) => set("accessibility_features", v)}
                      tEdit={tEdit}
                      locale={locale}
                      keroul={kerouLevelOf(form.amenities)}
                      onKeroulChange={(level) =>
                        setForm((prev) => ({
                          ...prev,
                          amenities: [
                            ...prev.amenities.filter((a) => a.id !== KEROUL_AMENITY_ID),
                            ...(level ? [{ id: KEROUL_AMENITY_ID, details: { niveau: level === "accessible" ? "Accessible" : "Partiellement accessible" } }] : []),
                          ],
                        }))
                      }
                    />
                  )}
                </InfoBlock>

                <InfoBlock title={tEdit("infoBlockRegistration")}>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{tEdit("citqLabel")}</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={form.citq_number}
                      onChange={(e) => set("citq_number", e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className={`${inputCls} sm:max-w-xs`}
                      placeholder={locale === "en" ? "e.g. 123456" : "ex. 123456"}
                    />
                  </div>
                </InfoBlock>

                <InfoBlock title={locale === "en" ? "Google rating" : "Note Google"}>
                  <GooglePlacePicker
                    listingId={listingId}
                    initial={initialGoogle}
                    defaultQuery={[form.title.split(/\s+[|–-]\s+/)[0], initialCity].filter(Boolean).join(" ")}
                  />
                </InfoBlock>
              </div>
              <RequiredNote tEdit={tEdit} />
            </SectionShell>
          )}

          {/* Section: Lien personnalisé */}
          {activeSection === "lienPersonnalise" && (
            <SectionShell title={t("sections.customSlug")}>
              <div className="space-y-5">
                <CustomSlugField
                  listingId={listingId}
                  initialCustomSlug={initialCustomSlug}
                  listingNumber={listingNumber}
                  region={form.region || null}
                  city={initialCity || null}
                />
              </div>
            </SectionShell>
          )}

          {/* Section: Publier */}
          {activeSection === "publier" && (() => {
            const canPublish = allRequiredComplete;

            // Admin en train de réviser une annonce importée d'un autre proprio —
            // remplace entièrement le flux gratuit/payant normal, jamais visible
            // pour un proprio sur sa propre annonce.
            if (isAdminReview && localImportStatus === "pending_review") {
              return (
                <SectionShell title={t("publish.adminReviewHeading")}>
                  <div className="max-w-md space-y-5">
                    {showPublishErrors && !canPublish && (
                      <PublishErrorBox
                        incompleteSectionIds={incompleteSectionIds}
                        onNavigate={(id) => { setActiveSection(id as SectionId); setShowPublishErrors(false); }}
                        getSectionLabel={getSectionLabel}
                        tEdit={tEdit}
                      />
                    )}

                    <div className="inline-flex items-center gap-1.5 bg-warning-50 text-warning-700 border border-warning-200 rounded-full px-3 py-1 text-xs font-semibold">
                      {t("publish.adminReviewBadge")}
                    </div>
                    <p className="text-base text-charcoal-500">{t("publish.adminReviewNote")}</p>

                    {publishError && (
                      <p className="text-sm text-error-600 bg-error-50 rounded-xl px-4 py-3">{publishError}</p>
                    )}

                    <button
                      onClick={() => {
                        if (!canPublish) { setShowPublishErrors(true); return; }
                        void runPublishAction(handleAdminPublish);
                      }}
                      disabled={publishLoading}
                      className="w-full bg-action text-white py-3 rounded-full font-bold hover:bg-action-hover transition-colors disabled:opacity-50 text-sm"
                    >
                      {publishLoading ? (locale === "en" ? "Publishing…" : "Publication…") : t("publish.adminPublishButton")}
                    </button>
                  </div>
                </SectionShell>
              );
            }

            if (isPublished) {
              const publishedDate = new Date(listingCreatedAt + (listingCreatedAt.includes("T") ? "" : "T12:00:00"));
              return (
                <SectionShell title={t("publish.headingActive")}>
                  <div className="space-y-5 max-w-md">
                    {justPublished && (() => {
                      const publicPath = buildListingPath(
                        { region: form.region, city: initialCity, listing_number: listingNumber, custom_slug: initialCustomSlug },
                        locale === "en" ? "en" : "fr"
                      );
                      return (
                        <div role="status" className="rounded-2xl border border-success-200 bg-success-50 px-5 py-4">
                          <p className="font-semibold text-success-700">{t("publish.nowLiveTitle")}</p>
                          <p className="mt-1 text-sm text-charcoal-600">{t("publish.nowLiveBodyNoBoost")}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {publicPath && (
                              <a
                                href={publicPath}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center bg-action text-white text-sm font-semibold px-4 py-2 rounded-full hover:bg-action-hover transition-colors"
                              >
                                {t("publish.viewLiveListing")}
                              </a>
                            )}
                            <Link
                              href={localePath("/dashboard/listings", locale)}
                              className="inline-flex items-center justify-center border border-[#ebebeb] bg-white text-charcoal-700 text-sm font-semibold px-4 py-2 rounded-full hover:border-charcoal-300 transition-colors"
                            >
                              {t("publish.backToListings")}
                            </Link>
                          </div>
                        </div>
                      );
                    })()}
                    <div className="bg-success-50 border border-success-200 rounded-2xl p-5 space-y-4">
                      <div className="flex items-center gap-2">
                        <svg className="w-5 h-5 text-success-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="text-heading-3 font-bold text-success-700">{tEdit("publishedLabel")}</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-charcoal-400 text-xs mb-0.5">{tEdit("publishedOn")}</p>
                          <p className="font-semibold text-charcoal-800">
                            {publishedDate.toLocaleDateString(locale === "en" ? "en-CA" : "fr-CA", { year: "numeric", month: "long", day: "numeric" })}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-heading-3 font-semibold text-charcoal-700 mb-3">{tEdit("myStats")}</p>
                      <div className="grid grid-cols-3 gap-2 text-sm">
                        <div>
                          <p className="text-charcoal-400 text-xs mb-0.5">{tEdit("statsViews")}</p>
                          <p className="font-semibold text-charcoal-800">{(viewsListing ?? 0).toLocaleString(locale === "en" ? "en-CA" : "fr-CA")}</p>
                        </div>
                        <div>
                          <p className="text-charcoal-400 text-xs mb-0.5">{tEdit("statsContacts")}</p>
                          <p className="font-semibold text-charcoal-800">{uniqueContacts.toLocaleString(locale === "en" ? "en-CA" : "fr-CA")}</p>
                        </div>
                        <div>
                          <p className="text-charcoal-400 text-xs mb-0.5">{tEdit("statsConversion")}</p>
                          <p className="font-semibold text-charcoal-800">
                            {viewsListing > 0 ? formatPercent(uniqueContacts / viewsListing, locale) : "—"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </SectionShell>
              );
            }

            return (
              <SectionShell title={t("publish.headingPaid")}>
                <div className="max-w-md space-y-5">
                  {showPublishErrors && !canPublish && (
                    <PublishErrorBox
                      incompleteSectionIds={incompleteSectionIds}
                      onNavigate={(id) => { setActiveSection(id as SectionId); setShowPublishErrors(false); }}
                      getSectionLabel={getSectionLabel}
                      tEdit={tEdit}
                    />
                  )}

                  <div className="rounded-2xl bg-primary-50 border border-primary-100 p-6">
                    <p className="text-3xl font-extrabold leading-tight text-charcoal-800">{t("publish.launchOfferTitle")}</p>
                  </div>

                  {publishError && (
                    <p className="text-sm text-error-600 bg-error-50 rounded-xl px-4 py-3">{publishError}</p>
                  )}

                  <button
                    onClick={() => {
                      if (!canPublish) { setShowPublishErrors(true); return; }
                      void runPublishAction(handlePublish);
                    }}
                    disabled={publishLoading}
                    className="w-full bg-action text-white py-3 rounded-full font-bold hover:bg-action-hover transition-colors disabled:opacity-50 text-sm"
                  >
                    {publishLoading ? t("publish.publishing") : t("publish.activateFree")}
                  </button>
                </div>
              </SectionShell>
            );
          })()}

          {/* Section: Vedette */}
          {BOOSTS_ENABLED && activeSection === "vedette" && (
            <SectionShell title={tEdit("featuredSectionTitle")}>
              {justPublished && (
                <div role="status" className="mb-6 flex items-start gap-3 rounded-2xl border border-success-200 bg-success-50 px-5 py-4">
                  <svg className="w-6 h-6 text-success-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="font-semibold text-success-700">{t("publish.nowLiveTitle")}</p>
                    <p className="mt-1 text-sm text-charcoal-600">{t("publish.nowLiveBody")}</p>
                  </div>
                </div>
              )}
              <FeaturedListingSection listingId={listingId} region={form.region} locked={!isPublished} />
            </SectionShell>
          )}

          {/* Section: Promotions */}
          {activeSection === "promotions" && (
            <SectionShell title={t("sections.promotions")}>
              <PromotionsSection listingId={listingId} />
            </SectionShell>
          )}

          {/* Section: Analyse */}
          {activeSection === "analyse" && (
            <SectionShell title={t("sections.analysis")}>
              <AnalyseSection
                userId={userId}
                listingId={listingId}
                photoCount={form.photos.length}
                title={form.title}
                description={form.description}
                amenities={form.amenities}
                nearbyActivities={form.nearby_activities}
                citqNumber={form.citq_number}
                icalUrl={linkedIcalUrl}
                initialBlocked={blocked}
                onNavigate={(s) => { setActiveSection(s as SectionId); setSaveError(""); setJustSaved(false); }}
                locale={locale}
              />
            </SectionShell>
          )}

          {/* Save bar */}
          {hasSaveButton && (
            <div className="mt-6 pt-5 border-t border-[#ebebeb] flex flex-col gap-2 max-lg:sticky max-lg:bottom-0 max-md:bottom-[calc(3.5rem+env(safe-area-inset-bottom))] max-lg:z-20 max-lg:bg-white max-lg:-mx-4 max-lg:px-4 sm:max-lg:-mx-6 sm:max-lg:px-6 max-lg:pb-3 max-lg:pt-3 max-lg:shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  // Empêche le blur d'un champ voisin (ex. légende de photo)
                  // de se déclencher avant le clic — même correctif que
                  // TranslateButton pour le même conflit focus/blur.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => void triggerSave(activeSection)}
                  disabled={saving || descBelowMin}
                  className="shrink-0 bg-action text-white px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-action-hover transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? (
                    <><Spinner />{tCommon("saving")}</>
                  ) : justSaved ? (
                    tCommon("saved")
                  ) : (
                    tCommon("save")
                  )}
                </button>
                {saveError && <p className="min-w-0 text-sm text-error-500">{saveError}</p>}
                {mobileNextButton}
              </div>
              {descBelowMin && (
                <p className="text-sm text-error-500">
                  {tEdit("descMinReason", { count: DESC_MIN - form.description.trim().length, min: DESC_MIN })}
                </p>
              )}
            </div>
          )}

          {/* Mobile, section sans bouton Enregistrer : Suivant seul dans la barre du bas */}
          {!hasSaveButton && mobileNextButton && (
            <div className="lg:hidden mt-6 flex sticky bottom-0 max-md:bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 bg-white -mx-4 px-4 sm:-mx-6 sm:px-6 py-3 border-t border-[#ebebeb] shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
              {mobileNextButton}
            </div>
          )}

          {/* Précédent / Suivant — parcours section par section (mobile : Précédent seul, Suivant est dans la barre du bas) */}
          {sectionIndex >= 0 && (
            <div className={`mt-6 pt-5 border-t border-[#ebebeb] flex items-center justify-between gap-3 ${prevSection ? "" : "max-lg:hidden"}`}>
              {prevSection ? (
                <button
                  type="button"
                  onClick={() => goToSection(prevSection.id)}
                  className="min-h-[44px] px-4 rounded-full text-sm font-semibold border border-[#ebebeb] text-charcoal-600 bg-white hover:bg-charcoal-50 transition-colors flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                  {tEdit("previousStep")}
                </button>
              ) : <span />}
              {nextSection && (
                <button
                  type="button"
                  onClick={() => goToSection(nextSection.id)}
                  className="max-lg:hidden min-h-[44px] px-4 rounded-full text-sm font-semibold border border-primary text-primary bg-white hover:bg-primary/5 transition-colors flex items-center gap-1.5 text-right"
                >
                  <span>{tEdit("nextStep", { section: getSectionLabel(nextSection.id) })}</span>
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Mobile : actions de l’annonce, sous les champs */}
        <div className="flex lg:hidden flex-col gap-2 mt-6">
          {isPublished ? (
            <button
              onClick={() => goToSection("publier")}
              className="w-full min-h-[44px] py-2.5 rounded-full text-sm font-semibold border border-[#ebebeb] text-charcoal-600 bg-white hover:bg-charcoal-50 transition-colors flex items-center justify-center gap-1.5"
            >
              {tEdit("publishedButton")} <span className="text-success-600">✓</span>
            </button>
          ) : (
            <button
              onClick={() => goToSection("publier")}
              className="w-full min-h-[44px] py-2.5 rounded-full text-sm font-semibold bg-action text-white hover:bg-action-hover transition-colors flex items-center justify-center"
            >
              {tEdit("publishButton")}
            </button>
          )}
          {BOOSTS_ENABLED && (
          <div>
            <button
              type="button"
              onClick={() => goToSection("vedette")}
              disabled={!isPublished}
              className={`w-full min-h-[44px] py-2.5 rounded-full text-sm font-semibold border transition-colors flex items-center justify-center ${isPublished ? "border-moss-500 text-moss-500 bg-white hover:bg-moss-500/5" : "border-[#ebebeb] text-charcoal-300 bg-charcoal-50 cursor-not-allowed"}`}
            >
              {tEdit("boostButton")}
            </button>
            {!isPublished && (
              <p className="text-xs text-charcoal-400 text-center mt-1.5">
                {tEdit("boostDisabled")}
              </p>
            )}
          </div>
          )}
          <div className="mt-2 pt-4 border-t border-[#ebebeb] space-y-2">
            <button
              onClick={() => setPreviewOpen(true)}
              disabled={!canPreview}
              title={!canPreview ? tEdit("previewDisabledTitle") : undefined}
              className={`w-full min-h-[44px] py-2.5 rounded-full text-sm font-semibold border transition-colors flex items-center justify-center ${canPreview ? "border-primary text-primary bg-white hover:bg-primary/5" : "border-[#ebebeb] text-charcoal-300 bg-charcoal-50 cursor-not-allowed"}`}
            >
              {tEdit("previewButton")}
            </button>
            <button
              onClick={() => setDeleteModalOpen(true)}
              className="w-full min-h-[44px] text-xs text-charcoal-400 hover:text-charcoal-600 transition-colors py-1 text-center flex items-center justify-center"
            >
              {tEdit("deleteButton")}
            </button>
          </div>
        </div>

      </div>
    </div>
    </>
  );
}

function Req() {
  return <span className="text-moss-500 font-medium">*</span>;
}

function RequiredNote({ tEdit }: { tEdit: ReturnType<typeof useTranslations> }) {
  return <p className="mt-6 text-xs text-charcoal-400">{tEdit("requiredFields")}</p>;
}

function PublishErrorBox({
  incompleteSectionIds,
  onNavigate,
  getSectionLabel,
  tEdit,
}: {
  incompleteSectionIds: string[];
  onNavigate: (id: string) => void;
  getSectionLabel: (id: string) => string;
  tEdit: ReturnType<typeof useTranslations>;
}) {
  return (
    <div className="border border-error-200 bg-error-50 rounded-xl p-4 space-y-2">
      <p className="text-sm font-semibold text-error-700">
        {tEdit("completeBeforePublish")}
      </p>
      <ul className="space-y-1">
        {incompleteSectionIds.map((id) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => onNavigate(id)}
              className="text-sm text-error-600 hover:text-error-800 hover:underline text-left"
            >
              → {getSectionLabel(id)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Bloc thématique d'une section longue (ex. Infos générales) — cadre léger
// + titre H3, pour découper visuellement sans ajouter d'entrée au menu.
function InfoBlock({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="rounded-2xl border border-[#ebebeb] p-5 sm:p-6 scroll-mt-24">
      <h3 className="text-heading-3 font-semibold text-charcoal-800 mb-4">{title}</h3>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

// Question courte + contrôle compact sur une seule ligne (Oui/Non, compteur).
function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-medium text-charcoal-700">{label}</span>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SectionShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-5">
        <h2 className="text-heading-2 font-semibold text-charcoal-800">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{children}</label>
  );
}

function Spinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

type TEditFn = ReturnType<typeof useTranslations>;

function CheckinTypeField({ value, onChange, tEdit }: { value: "autonomous" | "in_person"; onChange: (v: "autonomous" | "in_person") => void; tEdit: TEditFn }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <button type="button" onClick={() => onChange("autonomous")}
        className={`text-left p-4 rounded-xl border-2 transition-colors ${value === "autonomous" ? "border-primary bg-primary/5" : "border-[#ebebeb] bg-white hover:border-charcoal-300"}`}>
        <svg className="w-5 h-5 text-charcoal-500 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
        </svg>
        <p className="font-semibold text-base text-charcoal-800">{tEdit("checkinAutonomousTitle")}</p>
        <p className="text-sm text-charcoal-500 mt-0.5 leading-snug">{tEdit("checkinAutonomousDesc")}</p>
      </button>
      <button type="button" onClick={() => onChange("in_person")}
        className={`text-left p-4 rounded-xl border-2 transition-colors ${value === "in_person" ? "border-primary bg-primary/5" : "border-[#ebebeb] bg-white hover:border-charcoal-300"}`}>
        <svg className="w-5 h-5 text-charcoal-500 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
        <p className="font-semibold text-base text-charcoal-800">{tEdit("checkinInPersonTitle")}</p>
        <p className="text-sm text-charcoal-500 mt-0.5 leading-snug">{tEdit("checkinInPersonDesc")}</p>
      </button>
    </div>
  );
}

function DogPolicyFields({ max, sizeLimit, feeType, feeAmount, onChange, tEdit, locale }: {
  max: number | null;
  sizeLimit: DogSizeLimit | null;
  feeType: DogFeeType | null;
  feeAmount: number | null;
  onChange: (patch: Partial<Pick<FormState, "dogs_max" | "dogs_size_limit" | "dogs_fee_type" | "dogs_fee_amount">>) => void;
  tEdit: TEditFn;
  locale: string;
}) {
  // Tous les détails sont facultatifs : « — » = non précisé (un clic sur le choix actif l'efface)
  const count = max ?? 0;
  const hasFee = feeType === "per_night" || feeType === "per_stay";
  const choiceCls = (active: boolean) =>
    `text-left px-4 py-3 rounded-xl border-2 text-sm transition-colors ${active ? "border-primary bg-primary/5 font-medium text-charcoal-800" : "border-[#ebebeb] bg-white text-charcoal-600 hover:border-charcoal-300"}`;

  return (
    <div className="rounded-xl bg-charcoal-50 p-4 sm:p-5 space-y-5">
      <div>
        <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{tEdit("dogsMaxLabel")}</label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChange({ dogs_max: count <= 1 ? null : count - 1 })}
            disabled={count <= 0}
            aria-label={tEdit("dogsMaxDecrease")}
            className="w-9 h-9 rounded-full border border-[#ebebeb] bg-white flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg>
          </button>
          <span className="w-20 text-center text-sm font-semibold text-charcoal-800">{max ? tEdit("dogsMaxValue", { count }) : "—"}</span>
          <button
            type="button"
            onClick={() => onChange({ dogs_max: Math.min(DOGS_MAX_LIMIT, count + 1) })}
            disabled={count >= DOGS_MAX_LIMIT}
            aria-label={tEdit("dogsMaxIncrease")}
            className="w-9 h-9 rounded-full border border-[#ebebeb] bg-white flex items-center justify-center text-charcoal-600 hover:border-charcoal-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
          </button>
        </div>
      </div>

      <div>
        <p className="block text-sm font-medium text-charcoal-700 mb-1.5">{tEdit("dogsSizeLabel")}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label={tEdit("dogsSizeLabel")}>
          {DOG_SIZE_LIMITS.map((size) => (
            <button
              key={size}
              type="button"
              role="radio"
              aria-checked={sizeLimit === size}
              onClick={() => onChange({ dogs_size_limit: sizeLimit === size ? null : size })}
              className={choiceCls(sizeLimit === size)}
            >
              {dogSizeLabel(size, locale)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="block text-sm font-medium text-charcoal-700 mb-1.5">{tEdit("dogsFeeLabel")}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label={tEdit("dogsFeeLabel")}>
          <button type="button" role="radio" aria-checked={feeType === "free"} onClick={() => onChange({ dogs_fee_type: feeType === "free" ? null : "free" })} className={choiceCls(feeType === "free")}>
            {tEdit("dogsFeeFree")}
          </button>
          <button type="button" role="radio" aria-checked={hasFee} onClick={() => onChange({ dogs_fee_type: hasFee ? null : "per_night", ...(hasFee ? { dogs_fee_amount: null } : {}) })} className={choiceCls(hasFee)}>
            {tEdit("dogsFeePaid")}
          </button>
        </div>
        {hasFee && (
          <div className="flex items-center gap-2 mt-3">
            <div className="relative w-32 shrink-0">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={10000}
                value={feeAmount ?? ""}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onChange({ dogs_fee_amount: Number.isFinite(n) && n > 0 ? Math.min(n, 10000) : null });
                }}
                aria-label={tEdit("dogsFeeAmountLabel")}
                className={`${inputCls} bg-white pr-8`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-charcoal-400 pointer-events-none">$</span>
            </div>
            <select
              value={feeType}
              onChange={(e) => onChange({ dogs_fee_type: e.target.value as DogFeeType })}
              aria-label={tEdit("dogsFeeUnitLabel")}
              // inputCls force w-full, qui renvoyait ce menu sous le montant
              className={`${inputCls.replace("w-full", "")} bg-white min-w-0`}
            >
              <option value="per_night">{tEdit("dogsFeePerNight")}</option>
              <option value="per_stay">{tEdit("dogsFeePerStay")}</option>
            </select>
          </div>
        )}
      </div>
    </div>
  );
}

function AccessibilityFields({ value, onChange, tEdit, locale, keroul, onKeroulChange }: {
  value: AccessibilityFeatureId[];
  onChange: (v: AccessibilityFeatureId[]) => void;
  tEdit: TEditFn;
  locale: string;
  keroul: KerouLevel | null;
  onKeroulChange: (level: KerouLevel | null) => void;
}) {
  const isEn = locale === "en";
  const toggle = (id: AccessibilityFeatureId) =>
    onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <div className="rounded-xl bg-charcoal-50 p-4 sm:p-5 space-y-5">
      <p className="text-sm text-charcoal-500">{tEdit("reducedMobilityHint")}</p>
      {ACCESSIBILITY_GROUPS.map((group) => (
        <fieldset key={group.id}>
          <legend className="block text-sm font-medium text-charcoal-700 mb-2">{isEn ? group.labelEn : group.label}</legend>
          <div className="space-y-2">
            {group.features.map((f) => {
              const active = value.includes(f.id);
              return (
                <label
                  key={f.id}
                  className={`flex items-start gap-3 px-4 py-3 rounded-xl border-2 bg-white cursor-pointer transition-colors ${active ? "border-primary bg-primary/5" : "border-[#ebebeb] hover:border-charcoal-300"}`}
                >
                  <input type="checkbox" checked={active} onChange={() => toggle(f.id)} className="sr-only peer" />
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 w-4 h-4 rounded shrink-0 flex items-center justify-center border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 ${active ? "bg-primary border-primary" : "border-charcoal-200"}`}
                  >
                    {active && (
                      <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2 6l3 3 5-5" />
                      </svg>
                    )}
                  </span>
                  <span className={`text-sm ${active ? "font-medium text-charcoal-800" : "text-charcoal-600"}`}>{isEn ? f.labelEn : f.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      <fieldset>
        <legend className="block text-sm font-medium text-charcoal-700 mb-1">{isEn ? "Kéroul certification (optional)" : "Certification Kéroul (facultatif)"}</legend>
        <p className="mb-2 text-xs text-charcoal-500">
          {isEn
            ? "Kéroul is the Quebec organization that assesses tourist places on site. Fill this in only if your cabin is certified."
            : "Kéroul est l'organisme québécois qui évalue les lieux touristiques sur place. Ne remplissez ce champ que si votre chalet est certifié."}
        </p>
        <div className="flex flex-wrap gap-2">
          {([[null, isEn ? "None" : "Aucune"], ["partiel", isEn ? "Partially accessible" : "Partiellement accessible"], ["accessible", "Accessible"]] as [KerouLevel | null, string][]).map(([lvl, label]) => (
            <button
              key={String(lvl)}
              type="button"
              aria-pressed={keroul === lvl}
              onClick={() => onKeroulChange(lvl)}
              className={`rounded-full border-2 px-4 py-2 text-sm transition-colors ${keroul === lvl ? "border-primary bg-primary/5 font-medium text-charcoal-800" : "border-[#ebebeb] bg-white text-charcoal-600 hover:border-charcoal-300"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function ToggleField({ value, onChange, tEdit }: { value: boolean; onChange: (v: boolean) => void; tEdit: TEditFn }) {
  return (
    <div className="flex rounded-xl border border-[#ebebeb] overflow-hidden text-sm w-fit">
      <button type="button" onClick={() => onChange(false)}
        className={`px-5 py-2 font-medium transition-colors ${!value ? "bg-action text-white" : "text-charcoal-500 hover:bg-charcoal-50"}`}>
        {tEdit("no")}
      </button>
      <button type="button" onClick={() => onChange(true)}
        className={`px-5 py-2 font-medium transition-colors ${value ? "bg-action text-white" : "text-charcoal-500 hover:bg-charcoal-50"}`}>
        {tEdit("yes")}
      </button>
    </div>
  );
}
