import Link from "next/link";
import { TEXT_LINK_CLASSNAME } from "@/lib/textLinkClassName";
import LandingSearchCta from "./LandingSearchCta";
import ComboLinkChips from "./ComboLinkChips";
import { activeCitiesForTheme, activeRegionsForTheme, comboPath, getComboIndex } from "@/lib/comboLandings";
import ThemeHero from "@/components/ThemeHero";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SearchBar from "@/components/SearchBar";
import ListingCard, { type Listing } from "@/components/ListingCard";
import AccessibilityIcon from "@/components/AccessibilityIcon";
import { createClient } from "@/lib/supabase/server";
import { normalizePhotos } from "@/lib/photo";
import { getLocale } from "next-intl/server";
import { localePath } from "@/lib/localePath";
import { buildListingPath } from "@/lib/listingUrl";
import { SITE_URL } from "@/lib/siteUrl";
import { safeJsonLd } from "@/lib/jsonLd";
import { getAmenityLabels, type AmenityValue } from "@/lib/amenities-catalog";
import { REGIONS, getRegionByDbValue } from "@/lib/regions";
import {
  ACCESSIBILITY_COLUMNS, ACCESSIBILITY_GROUPS, ACCESSIBLE_PATH_EN, ACCESSIBLE_PATH_FR,
  accessibilityFeatureLabel, accessibilityShortSummary, kerouLabel, kerouLevelOf, parseAccessibility,
  type AccessibilityFeatureId, type AccessibilityInfo, type KerouLevel,
} from "@/lib/accessibility";

// Page SEO/GEO « location chalet accessible mobilité réduite »
// (/chalets/accessible-mobilite-reduite, /en/cabins/wheelchair-accessible).
// Même patron que DogFriendlyLanding.tsx : réponses de la FAQ calculées sur
// les vraies fiches, jamais un chiffre inventé.

type AccessibleListing = Listing & { accessibility: AccessibilityInfo; keroul: KerouLevel | null };

function plural(n: number, one: string, other: string) {
  return n > 1 ? other : one;
}

export function buildAccessibleMeta(isEn: boolean, count = 0) {
  return {
    title: isEn
      ? "Accessible cabin rentals for reduced mobility in Quebec"
      : `Chalet à louer accessible aux personnes à mobilité réduite au Québec${count >= 10 ? ` · ${count} chalets` : ""}`,
    description: isEn
      ? "Find a cabin for rent in Quebec adapted to people with reduced mobility: step-free entrance, roll-in shower, grab bars, full ground floor. Details on every listing, direct contact with owners."
      : "Trouvez un chalet à louer au Québec adapté aux personnes à mobilité réduite : entrée de plain-pied, douche sans seuil, barres d'appui, rez-de-chaussée complet. Détails sur chaque fiche, contact direct avec les propriétaires.",
  };
}

export default async function AccessibleLanding() {
  const [supabase, locale, comboIndex] = await Promise.all([createClient(), getLocale(), getComboIndex()]);
  const isEn = locale === "en";
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: rawListings } = await supabase
    .from("listings")
    .select(
      `id, title, title_en, region, city, price_low, price_on_request, capacity, bedrooms, photos, amenities, listing_number, custom_slug, ${ACCESSIBILITY_COLUMNS}`
    )
    .eq("is_published", true)
    .eq("reduced_mobility", true)
    .order("unclaimed_rank", { ascending: true })
    .order("score", { ascending: false })
    .order("created_at", { ascending: false });

  const listings: AccessibleListing[] = (rawListings ?? []).map((l) => ({
    id: l.id as string,
    title: (((isEn && l.title_en) ? l.title_en : l.title) as string | null) ?? "",
    region: (l.region as string | null) ?? "",
    city: (l.city as string | null) ?? null,
    listing_number: (l.listing_number as number | null) ?? null,
    custom_slug: (l.custom_slug as string | null) ?? null,
    price: (l.price_low as number) ?? 0,
    priceOnRequest: (l.price_on_request as boolean) ?? false,
    capacity: (l.capacity as number) ?? 1,
    bedrooms: (l.bedrooms as number) ?? 1,
    photos: normalizePhotos(l.photos).map((p) => p.url),
    tags: Array.isArray(l.amenities) ? getAmenityLabels(l.amenities as AmenityValue[], locale).slice(0, 3) : [],
    accessibility: parseAccessibility(l as Record<string, unknown>),
    keroul: kerouLevelOf(l.amenities),
  }));
  // Les plus complètes d'abord (nombre d'éléments présents, décroissant) ; « Accessible, détails sur la fiche » sans éléments en dernier
  listings.sort((a, b) => b.accessibility.features.length - a.accessibility.features.length);

  const count = listings.length;
  const nKeroul = listings.filter((l) => l.keroul !== null).length;
  const withFeature = (id: AccessibilityFeatureId) => listings.filter((l) => l.accessibility.features.includes(id)).length;
  const showerCount = withFeature("step_free_shower");
  const groundFloorCount = withFeature("ground_floor_living");
  const entranceCount = withFeature("step_free_entrance");

  const regionCounts = REGIONS
    .map((r) => ({ region: r, count: listings.filter((l) => l.region === r.dbValue).length }))
    .filter((r) => r.count > 0);

  const pagePath = isEn ? ACCESSIBLE_PATH_EN : ACCESSIBLE_PATH_FR;
  const regionName = (dbValue: string) => (isEn ? getRegionByDbValue(dbValue)?.nameEn ?? dbValue : dbValue);
  const nounOther = isEn ? "accessible cabins" : "chalets accessibles";
  const searchPath = (regionDbValue?: string) => {
    const params = new URLSearchParams({ accessible: "1" });
    if (regionDbValue) params.set("region", regionDbValue);
    return localePath(`/chalets?${params.toString()}`, locale);
  };

  const criteriaList = ACCESSIBILITY_GROUPS
    .map((g) => `${(isEn ? g.labelEn : g.label).toLowerCase()} (${g.features.map((f) => accessibilityFeatureLabel(f.id, locale).split(" (")[0].toLowerCase()).join(", ")})`)
    .join(isEn ? "; " : " ; ");

  const statAnswer = (n: number, fr: string, en: string) =>
    isEn
      ? `Right now, ${n} out of ${count} accessible ${plural(count, "cabin", "cabins")} on Kabanalouer ${plural(n, "has", "have")} ${en}. Each listing shows exactly which features are available.`
      : `En ce moment, ${n} ${plural(n, "chalet", "chalets")} sur ${count} ${plural(n, "offre", "offrent")} ${fr}. Chaque fiche indique précisément les éléments disponibles.`;

  const faq: { question: string; answer: string }[] = isEn
    ? [
        {
          question: "How do I find a cabin accessible to people with reduced mobility in Quebec?",
          answer: `Every cabin on this page was declared accessible by its owner${count > 0 ? ` (${count} ${plural(count, "cabin", "cabins")} right now)` : ""}. Each listing details the entrance, bathroom and bedroom features. You can also turn on the "Accessible to people with reduced mobility" filter in the search.`,
        },
        {
          question: "Which accessibility features are listed?",
          answer: `Owners can specify 9 features in 3 areas: ${criteriaList}.`,
        },
        ...(count > 0
          ? [
              { question: "Are there cabins with a roll-in shower?", answer: statAnswer(showerCount, "", "a step-free (roll-in) shower") },
              { question: "Are there cabins with everything on one level?", answer: statAnswer(groundFloorCount, "", "a full ground floor (bedroom, living room and kitchen with no steps)") },
            ]
          : []),
        {
          question: "How can I make sure the cabin meets my needs?",
          answer: "Contact the owner directly through the listing to ask for measurements or photos of the entrance, bathroom and bedroom. There are no service fees or commission.",
        },
      ]
    : [
        {
          question: "Comment trouver un chalet accessible aux personnes à mobilité réduite au Québec ?",
          answer: `Tous les chalets de cette page ont été déclarés accessibles par leur propriétaire${count > 0 ? ` (${count} ${plural(count, "chalet", "chalets")} en ce moment)` : ""}. Chaque fiche détaille l'entrée, la salle de bain, la chambre et la circulation. Vous pouvez aussi activer le filtre « Accessible aux personnes à mobilité réduite » dans la recherche. Certains chalets sont aussi certifiés par Kéroul, l'organisme québécois de référence en tourisme accessible.`,
        },
        {
          question: "Quels critères d'accessibilité sont indiqués ?",
          answer: `Les propriétaires peuvent préciser 9 éléments répartis en 3 zones : ${criteriaList}.`,
        },
        {
          question: "Qu'est-ce que la certification Kéroul ?",
          answer: `Kéroul est un organisme québécois qui évalue l'accessibilité des lieux touristiques sur place et les classe « accessible » ou « partiellement accessible ». ${nKeroul > 0 ? `${nKeroul} ${plural(nKeroul, "chalet", "chalets")} sur Kabanalouer ${plural(nKeroul, "est certifié", "sont certifiés")}.` : "Aucun chalet de Kabanalouer n'est certifié pour l'instant."}`,
        },
        ...(count > 0
          ? [
              { question: "Y a-t-il des chalets avec une douche sans seuil ?", answer: statAnswer(showerCount, "une douche sans seuil (italienne ou de plain-pied)", "") },
              { question: "Y a-t-il des chalets entièrement de plain-pied ?", answer: statAnswer(groundFloorCount, "un rez-de-chaussée complet (chambre, salon et cuisine accessibles sans marches)", "") },
            ]
          : []),
        {
          question: "Comment m'assurer que le chalet convient à mes besoins ?",
          answer: "Contactez directement le propriétaire depuis la fiche pour lui demander des mesures ou des photos de l'entrée, de la salle de bain et de la chambre. Aucuns frais de service ni commission.",
        },
      ];

  const tips: { title: string; body: string }[] = isEn
    ? [
        { title: "Compare the measurements", body: "Door widths, thresholds and turning space are listed in inches and centimetres. Compare them with your wheelchair or walker." },
        { title: "Ask for photos", body: "Photos of the entrance, shower and bedroom help you check the layout before booking." },
        { title: "Think about the way in", body: "Ask about the path from the parking to the door: gravel, slope, snow clearing in winter." },
        { title: "Share your needs", body: "Describe your needs in your first message: the owner can confirm what fits and what doesn't." },
      ]
    : [
        { title: "Comparez les mesures à votre fauteuil", body: "La largeur des portes, la hauteur des seuils et l'espace de rotation sont indiqués en centimètres et en pouces. Mesurez votre fauteuil ou votre marchette (largeur et rayon de rotation) et comparez avant d'écrire au propriétaire." },
        { title: "Du stationnement à la porte", body: "Le chemin compte autant que l'entrée : gravier, pente, marches de patio, éclairage le soir. L'hiver, demandez qui déneige l'allée et la rampe, et à quel moment." },
        { title: "La salle de bain, point par point", body: "Douche sans seuil, banc de douche, barres d'appui près de la toilette et dans la douche, hauteur de la toilette, espace libre sous le lavabo. Demandez une photo de chacun." },
        { title: "Tout au rez-de-chaussée ?", body: "Vérifiez qu'au moins une chambre, une salle de bain, la cuisine et le salon sont accessibles sans marches. Un chalet « partiellement accessible » peut avoir des chambres à l'étage pour le reste du groupe." },
        { title: "La certification Kéroul", body: "Kéroul est l'organisme québécois de référence en tourisme accessible. Il évalue les lieux sur place et les classe « accessible » ou « partiellement accessible ». Quand un chalet est certifié, la fiche l'indique." },
        { title: "Autour du chalet", body: "Demandez si le terrain, la terrasse, le quai ou la plage sont accessibles, et s'il y a du matériel sur place (fauteuil de plage, lève-personne, banc de douche). Certains propriétaires en prêtent." },
      ];

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: isEn ? "Cabin rentals in Quebec" : "Location de chalet au Québec", item: `${SITE_URL}${isEn ? "/en" : "/"}` },
      { "@type": "ListItem", position: 2, name: isEn ? "Cabins" : "Chalets", item: `${SITE_URL}${localePath("/chalets", locale)}` },
      { "@type": "ListItem", position: 3, name: isEn ? "Accessible cabins" : "Chalets accessibles", item: `${SITE_URL}${pagePath}` },
    ],
  };

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: isEn ? "Cabins for rent accessible to people with reduced mobility in Quebec" : "Chalets à louer accessibles aux personnes à mobilité réduite au Québec",
    numberOfItems: count,
    itemListElement: listings.map((l, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "LodgingBusiness",
        name: l.title,
        url: `${SITE_URL}${buildListingPath(
          { region: l.region, city: l.city ?? null, listing_number: l.listing_number ?? null, custom_slug: l.custom_slug ?? null },
          isEn ? "en" : "fr"
        ) ?? `/chalets/${l.id}`}`,
        address: {
          "@type": "PostalAddress",
          addressLocality: l.city ?? regionName(l.region),
          addressRegion: regionName(l.region),
          addressCountry: "CA",
        },
        amenityFeature: l.accessibility.features.map((id) => ({
          "@type": "LocationFeatureSpecification",
          name: accessibilityFeatureLabel(id, locale),
          value: true,
        })),
      },
    })),
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((q) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: { "@type": "Answer", text: q.answer },
    })),
  };

  // Maillage : page région × type quand elle existe (3 chalets et plus),
  // sinon la recherche filtrée ; villes × type actives (lib/comboLandings.ts)
  const regionComboPaths = new Map(
    activeRegionsForTheme(comboIndex, "accessible").map((l) => [l.region.slug, comboPath(l.theme, l.region, null, isEn)])
  );
  const cityComboLinks = activeCitiesForTheme(comboIndex, "accessible").map((l) => ({
    href: comboPath(l.theme, l.region, l.city, isEn),
    label: l.city!,
    count: l.count,
  }));

  return (
    <div className="flex flex-col min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }} />
      <Navbar />
      <main className="flex flex-1 flex-col">

      {/* ── Hero ── */}
      <ThemeHero
        themeKey="accessible"
        isEn={isEn}
        crumbs={[{ label: isEn ? "Cabins" : "Chalets", href: localePath("/chalets", locale) }, { label: isEn ? "Accessible" : "Mobilité réduite" }]}
        title={isEn ? "Accessible cabin rentals for people with reduced mobility" : "Location de chalet accessible aux personnes à mobilité réduite"}
        intro={isEn
          ? `Kabanalouer lists ${count} ${plural(count, "cabin", "cabins")} declared accessible by their owner in Quebec. Each listing shows which of 9 measured features are present: step-free entrance, door of at least 32 in (81 cm), roll-in shower, grab bars, 60 in (150 cm) turning space, full ground floor and more.${nKeroul > 0 ? ` ${nKeroul} ${plural(nKeroul, "is", "are")} also Kéroul certified.` : ""} You write directly to the owner to confirm the measurements, with no service fees.`
          : `Kabanalouer liste ${count} ${plural(count, "chalet déclaré", "chalets déclarés")} accessible${count > 1 ? "s" : ""} par leur propriétaire au Québec. Pour chacun, la fiche indique lesquels de 9 éléments mesurés sont présents : entrée de plain-pied, porte d'au moins 81 cm, douche sans seuil, barres d'appui, espace de rotation de 150 cm, rez-de-chaussée complet et plus.${nKeroul > 0 ? ` ${nKeroul} ${plural(nKeroul, "est aussi certifié", "sont aussi certifiés")} par Kéroul.` : ""} Vous écrivez directement au propriétaire pour confirmer les mesures, sans frais de service.`}
        icon={<AccessibilityIcon className="w-6 h-6" />}
      >
        <SearchBar />
      </ThemeHero>

      {/* ── Listings ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-heading-2 font-bold text-charcoal-900">
              {isEn
                ? `${count} accessible ${plural(count, "cabin", "cabins")}`
                : `${count} ${plural(count, "chalet accessible", "chalets accessibles")}`}
            </h2>
            <p className="text-charcoal-500 mt-1 text-sm">
              {isEn ? "Direct contact · No service fees" : "Contact direct · Aucuns frais de service"}
            </p>
          </div>
          {count > 0 && (
            <Link href={searchPath()} className={`text-sm hidden md:block shrink-0 ${TEXT_LINK_CLASSNAME}`}>
              {isEn ? `See all ${nounOther} →` : `Voir tous les ${nounOther} →`}
            </Link>
          )}
        </div>

        {count === 0 ? (
          <div className="py-16 text-center">
            <p className="font-semibold text-charcoal-800 mb-1">
              {isEn ? "No accessible cabins yet" : "Aucun chalet accessible pour le moment"}
            </p>
            <p className="text-base text-charcoal-400 mb-6">
              {isEn ? "New cabins are added regularly." : "De nouveaux chalets s'ajoutent régulièrement."}
            </p>
            <Link
              href={localePath("/chalets", locale)}
              className="inline-flex bg-action text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-action-hover transition-colors"
            >
              {isEn ? "See all cabins" : "Voir tous les chalets"}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((listing) => {
              const summary = accessibilityShortSummary(listing.accessibility, locale);
              return (
                <div key={listing.id}>
                  <ListingCard listing={listing} currentUserId={user?.id ?? null} />
                  {summary && (
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-charcoal-600">
                      <AccessibilityIcon className="w-4 h-4 text-primary shrink-0" />
                      <span className="truncate">{summary}</span>
                    </p>
                  )}
                  {listing.keroul && (
                    <p className="mt-1 text-sm font-medium text-charcoal-700">{kerouLabel(listing.keroul, locale)}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Bannière proprios ── */}
      <section className="bg-inverse text-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between md:py-14 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-white/70">{isEn ? "Are you an owner?" : "Vous êtes proprio ?"}</p>
            <h2 className="mt-2 text-heading-2 font-bold text-white">
              {isEn ? "Is your cabin accessible? Add it for free" : "Votre chalet est accessible ? Ajoutez-le gratuitement"}
            </h2>
            <p className="mt-3 text-base text-white/80">
              {isEn
                ? "Travelers with reduced mobility have very few choices. List the 9 features of your cabin and be among the first they find."
                : "Les voyageurs à mobilité réduite ont très peu de choix. Indiquez les 9 éléments de votre chalet et soyez parmi les premiers qu'ils trouvent."}
            </p>
          </div>
          <Link
            href={localePath("/signup?role=host&next=%2Fdashboard%2Flistings%2Fnew", locale)}
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-action px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-action-hover"
          >
            {isEn ? "Add my cabin" : "Ajouter mon chalet"}
          </Link>
        </div>
      </section>

      {/* ── By region ── */}
      {regionCounts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 w-full">
          <h2 className="text-heading-2 font-bold text-charcoal-900 mb-4">
            {isEn ? "Accessible cabins by region" : "Chalets accessibles par région"}
          </h2>
          <div className="flex flex-wrap gap-2">
            {regionCounts.map(({ region, count: n }) => {
              const href = regionComboPaths.get(region.slug);
              const label = `${isEn ? region.nameEn : region.name} (${n})`;
              return href ? (
                <Link
                  key={region.slug}
                  href={href}
                  className="px-4 py-2 rounded-full border border-charcoal-100 text-sm text-charcoal-700 hover:border-primary hover:text-primary hover:bg-primary/5 transition-colors"
                >
                  {label}
                </Link>
              ) : (
                <span key={region.slug} className="px-4 py-2 rounded-full border border-charcoal-100 text-sm text-charcoal-600">
                  {label}
                </span>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Par ville (pages ville × type actives) ── */}
      {cityComboLinks.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 w-full">
          <ComboLinkChips title={isEn ? "Accessible cabins by town" : "Chalets accessibles par ville"} links={cityComboLinks} />
        </section>
      )}

      {/* ── Criteria ── */}
      <section className="bg-charcoal-50 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div>
          <h2 className="text-heading-2 font-bold text-charcoal-800 mb-2">
            {isEn ? "What the owners specify" : "Ce que les propriétaires précisent"}
          </h2>
          <p className="text-base text-charcoal-500 mb-8">
            {isEn
              ? "Each accessible listing shows which of these 9 features are available."
              : "Chaque fiche accessible indique lesquels de ces 9 éléments sont présents."}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ACCESSIBILITY_GROUPS.map((group) => (
              <div key={group.id} className="bg-white rounded-2xl border border-[#ebebeb] p-5">
                <h3 className="text-heading-3 font-semibold text-charcoal-800 mb-3">{isEn ? group.labelEn : group.label}</h3>
                <ul className="space-y-2 text-base text-charcoal-500">
                  {group.features.map((f) => (
                    <li key={f.id} className="flex gap-2">
                      <svg className="w-5 h-5 text-primary shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      <span>{isEn ? f.labelEn : f.label}</span>
                      {count >= 5 && (
                        <span className="ml-auto shrink-0 pl-2 text-sm text-charcoal-400">
                          {withFeature(f.id)} {isEn ? plural(withFeature(f.id), "cabin", "cabins") : plural(withFeature(f.id), "chalet", "chalets")}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {count > 0 && entranceCount > 0 && (
            <p className="text-sm text-charcoal-500 mt-6">
              {isEn
                ? `${entranceCount} of the ${count} accessible ${plural(count, "cabin", "cabins")} ${plural(entranceCount, "has", "have")} step-free access or a ramp.`
                : `${entranceCount} ${plural(entranceCount, "chalet", "chalets")} sur ${count} ${plural(entranceCount, "offre", "offrent")} un accès de plain-pied ou une rampe.`}
            </p>
          )}
        </div>
        </div>
      </section>

      {/* ── Tips ── */}
      <section className="bg-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div>
          <h2 className="text-heading-2 font-bold text-charcoal-800 mb-8">
            {isEn ? "Before booking an accessible cabin" : "Choisir un chalet accessible"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {tips.map((tip) => (
              <div key={tip.title} className="rounded-2xl border border-[#ebebeb] p-5">
                <h3 className="text-heading-3 font-semibold text-charcoal-800 mb-2">{tip.title}</h3>
                <p className="text-base text-charcoal-500 leading-relaxed">{tip.body}</p>
              </div>
            ))}
          </div>
        </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="bg-charcoal-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div>
          <h2 className="text-heading-2 font-bold text-charcoal-800 mb-8">
            {isEn ? "Frequently asked questions" : "Questions fréquentes"}
          </h2>
          <div className="space-y-6">
            {faq.map((item) => (
              <div key={item.question}>
                <h3 className="text-heading-3 font-semibold text-charcoal-800 mb-2">{item.question}</h3>
                <p className="text-charcoal-500 text-base leading-relaxed">{item.answer}</p>
              </div>
            ))}
          </div>
          {count > 0 && <LandingSearchCta href={searchPath()} isEn={isEn} />}
        </div>
        </div>
      </section>

      </main>

      <Footer />
    </div>
  );
}
