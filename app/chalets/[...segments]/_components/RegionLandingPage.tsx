import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SearchBar from "@/components/SearchBar";
import ListingCard from "@/components/ListingCard";
import OwnersSlimBanner from "@/components/chalets/OwnersSlimBanner";
import { frInt } from "@/lib/frTypography";
import { safeJsonLd } from "@/lib/jsonLd";
import { SITE_URL } from "@/lib/siteUrl";
import { buildListingPath } from "@/lib/listingUrl";
import { REGIONS, type RegionConfig } from "@/lib/regions";
import { getComboIndex, activeThemesInRegion, comboPath, comboLinkLabel } from "@/lib/comboLandings";
import { getDealsData } from "@/lib/dealsData";
import { getRegionContent } from "@/content/regions";
import {
  MIN_TABLE_CITY_LISTINGS, MIN_THEME_CHIP, PLACE_THEMES, computePlaceStats, driveRange, formatDrive, isCityIndexed, pickGrid,
  type ThemeKey,
} from "@/lib/placeStats";
import { regionPath, cityPath, regionPlace, typicalDrive } from "@/lib/placeRouting";
import { CHIP, CHIP_ACTIVE, CHIP_IDLE, Rich, WRAP, localizeHref, plain, renderTranslated, type Tr } from "./ThemeLandingPage";
import { THEME_SUFFIX, chalets, joinFr, money, searchHref, themeRegionLink, toCardListing, upperFirst, withArticle } from "./placeShared";

// Page région : /chalets/laurentides · /en/cabins/laurentians. Intro « réponse directe », chiffres, pastilles de thèmes, grille de 24 fiches,
// secteurs, tableau par ville, saisons, FAQ calculée. Tout vient des fiches (lib/placeStats.ts) et de content/geo et content/regions.
// L'anglais est la traduction du français (rendu en deux passes, voir renderTranslated).

const SEASONS = [
  { key: "hiver", label: "Hiver", themes: ["spa", "sauna"] },
  { key: "printemps", label: "Printemps", themes: ["spa", "chiens"] },
  { key: "ete", label: "Été", themes: ["eau", "chiens"] },
  { key: "automne", label: "Automne", themes: ["chiens", "spa"] },
] as const;

export default async function RegionLandingPage({ region, theme, locale = "fr" }: { region: RegionConfig; theme?: string; locale?: string }) {
  return renderTranslated(locale, (tr) => body({ region, theme, locale, tr }));
}

async function body({ region, theme, locale, tr }: { region: RegionConfig; theme?: string; locale: string; tr: Tr }) {
  const fr: Tr = tr;
  const en = locale === "en";
  const lp = (path: string) => localizeHref(path, locale);
  const loc = (text: string) => (en ? text : fr(text));
  const [{ rows, updatedAt }, comboIndex] = await Promise.all([getDealsData(), getComboIndex()]);
  const stats = computePlaceStats(rows, region, updatedAt);
  const content = getRegionContent(region.slug);
  const place = regionPlace(region);
  const here = regionPath(region, locale);
  const regionRows = rows.filter((r) => r.region === region.dbValue);
  const rName = (r: RegionConfig) => (en ? r.nameEn : r.name);
  const drive = typicalDrive(region.slug, stats.byCity);
  const regionSubject = withArticle(region.genitive);
  const plural = /^les /.test(regionSubject);

  // ── Pastilles et grille ──
  const chips = PLACE_THEMES.map((t) => ({ ...t, n: stats.themes[t.key] })).filter((t) => t.n >= MIN_THEME_CHIP).sort((a, b) => b.n - a.n);
  const active = chips.find((c) => c.slug === theme) ?? null;
  const filtered = active ? regionRows.filter(active.test) : regionRows;
  const picked = pickGrid(filtered);
  const topCities = stats.byCity.slice(0, 3).map((c) => c.city);
  const indexedCity = (city: string) => isCityIndexed(rows, region, city);

  const nSpa = stats.themes.spa;
  const nEau = stats.themes.eau;

  // ── FAQ (6 questions, toutes calculées) ──
  const sectorsList = stats.bySector.map((s) => `${s.sector.name} (${s.count} ${chalets(s.count)})`);
  const citiesList = stats.byCity.slice(0, 3).map((c) => `${c.city} (${c.count})`);
  const link = (key: ThemeKey) => themeRegionLink(comboIndex, region, key, en);
  const mdLink = (key: ThemeKey, text: string) => {
    const l = link(key);
    return l ? `[${text}](${l.hrefFr})` : text;
  };
  const range = driveRange(stats.byCity.filter((c) => c.count > 0).map((c) => ({ regionSlug: region.slug, slug: c.slug })));
  const sectorDrives = stats.bySector
    .map((s) => ({ name: s.sector.name, r: driveRange(s.cities.map((c) => ({ regionSlug: region.slug, slug: c.slug }))) }))
    .filter((s): s is { name: string; r: NonNullable<typeof s.r> } => !!s.r);
  const faqRaw: ({ q: string; a: string } | null)[] = [
    stats.prixMin !== null && stats.prixMedian !== null
      ? {
          q: `Combien coûte la location d'un chalet ${place} ?`,
          a: `Sur Kabanalouer, les prix de départ commencent à ${frInt(stats.prixMin)} $ la nuit, avec un prix médian de ${frInt(Math.round(stats.prixMedian))} $.${stats.nAvecPrix >= 5 && stats.prixP10 !== null && stats.prixP90 !== null ? ` La plupart des chalets se situent entre ${frInt(stats.prixP10)} $ et ${frInt(stats.prixP90)} $ la nuit.` : ""} Les prix montent pendant le temps des Fêtes et la semaine de relâche. Le propriétaire confirme le prix final pour vos dates.`,
        }
      : null,
    stats.count > 0
      ? {
          q: `Où louer un chalet ${place} ?`,
          a: `${sectorsList.length >= 2 ? `Les chalets se répartissent en ${sectorsList.length} secteurs : ${joinFr(sectorsList)}. ` : ""}Les villes qui comptent le plus de chalets sont ${joinFr(citiesList)}.`,
        }
      : null,
    range
      ? {
          q: `À combien de temps de ${range.origin} sont les chalets ${region.genitive} ?`,
          a: `${sectorDrives.length >= 2 ? `Selon le secteur : ${joinFr(sectorDrives.map((s) => `${s.name}, de ${formatDrive(s.r.min)} à ${formatDrive(s.r.max)}`))}. ` : `Selon la ville, de ${formatDrive(range.min)} à ${formatDrive(range.max)} de ${range.origin} en voiture. `}Ces temps sont indicatifs : ils ne tiennent pas compte de la circulation ni de la météo.`,
        }
      : null,
    nSpa + nEau > 0
      ? {
          q: `Y a-t-il des chalets avec spa ou au bord de l'eau ${place} ?`,
          a: `Oui : ${nSpa} ${chalets(nSpa)} ${nSpa === 1 ? "a" : "ont"} un spa et ${nEau} ${nEau === 1 ? "est" : "sont"} au bord de l'eau. ${[nSpa > 0 ? mdLink("spa", `Voir les chalets avec spa ${place}`) : "", nEau > 0 ? mdLink("eau", `Voir les chalets au bord de l'eau ${place}`) : ""].filter(Boolean).join(" · ")}`,
        }
      : null,
    stats.themes.chiens > 0
      ? {
          q: `Peut-on louer un chalet ${place} avec son chien ?`,
          a: `Oui : ${stats.themes.chiens} ${chalets(stats.themes.chiens)} ${stats.themes.chiens === 1 ? "accepte" : "acceptent"} les chiens. Les conditions (nombre, poids, frais) sont indiquées sur chaque fiche. ${mdLink("chiens", `Voir les chalets qui acceptent les chiens ${place}`)}`,
        }
      : null,
    {
      q: "Y a-t-il des frais de service ?",
      a: "Non. Vous contactez directement le propriétaire, sans frais de service ni commission. Demandez-lui le prix total, avec le ménage et les taxes.",
    },
  ];
  const faq = faqRaw.filter((f): f is { q: string; a: string } => !!f).map((f) => ({ q: fr(f.q), a: fr(f.a) }));

  // ── Tableau ──
  const tableCities = stats.byCity.filter((c) => c.count >= MIN_TABLE_CITY_LISTINGS);
  const otherCities = stats.byCity.filter((c) => c.count < MIN_TABLE_CITY_LISTINGS);
  const updated = new Date(stats.updatedAt).toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" });

  // ── Autres régions ──
  const otherRegions = REGIONS.filter((r) => r.slug !== region.slug)
    .map((r) => ({ r, s: computePlaceStats(rows, r, updatedAt) }))
    .filter((x) => x.s.count > 0)
    .sort((a, b) => b.s.count - a.s.count);

  // ── JSON-LD ──
  const crumbs = [
    { name: "Location de chalet au Québec", href: lp("/") },
    { name: "Régions", href: lp("/regions") },
    { name: region.name, href: here },
  ];
  const pts = regionRows.filter((r) => r.lat !== null && r.lng !== null);
  const center = pts.length ? { lat: pts.reduce((s, r) => s + (r.lat as number), 0) / pts.length, lng: pts.reduce((s, r) => s + (r.lng as number), 0) / pts.length } : null;
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: fr(c.name), item: `${SITE_URL}${c.href}` })) },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: picked.map((r, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE_URL}${buildListingPath({ region: r.region, city: r.city, listing_number: r.listingNumber, custom_slug: r.customSlug }, en ? "en" : "fr") ?? lp(`/chalets/${r.id}`)}`,
        name: en && r.titleEn ? r.titleEn : r.title,
      })),
    },
    ...(faq.length > 0 ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plain(f.a) } })) }] : []),
    {
      "@context": "https://schema.org",
      "@type": "TouristDestination",
      name: en ? region.nameEn : region.name,
      url: `${SITE_URL}${here}`,
      ...(center ? { geo: { "@type": "GeoCoordinates", latitude: Number(center.lat.toFixed(4)), longitude: Number(center.lng.toFixed(4)) } } : {}),
      ...(stats.bySector.length > 0 ? { containsPlace: stats.bySector.map((s) => ({ "@type": "Place", name: en ? s.sector.nameEn : s.sector.name })) } : {}),
    },
  ];

  const tiles = [
    { value: String(stats.count), label: "chalets" },
    stats.prixMin !== null ? { value: money(stats.prixMin, en), label: "prix le plus bas, par nuit" } : { value: String(stats.nExploitants), label: "exploitants" },
    { value: String(stats.byCity.length), label: stats.byCity.length === 1 ? "ville" : "villes" },
    drive ? { value: formatDrive(drive.minutes), label: `de ${drive.origin}, en voiture` } : null,
  ].filter((t): t is { value: string; label: string } => !!t);

  const buttonHref = lp(searchHref(region, null, active ? active.key : null));

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 pb-16">
        {jsonLd.map((d, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(d) }} />
        ))}

        {/* ── 1. Hero : photo de la région, fil d'Ariane, H1, recherche ── */}
        <section className="relative z-10 min-h-[420px] sm:min-h-[460px]">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <Image src={region.heroImage} alt="" fill priority fetchPriority="high" quality={85} sizes="100vw" className="object-cover object-center" />
            <div className="absolute inset-0 bg-black/45" />
          </div>
          <div className="relative z-10 flex min-h-[420px] flex-col items-center justify-center px-4 py-10 text-center text-white sm:min-h-[460px]">
            <nav aria-label={fr("Fil d'Ariane")} className="mb-4 flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-white/85">
              {crumbs.map((c, i) => (
                <span key={c.href + i} className="flex items-center gap-1.5">
                  {i > 0 && <span aria-hidden="true">›</span>}
                  {i < crumbs.length - 1 ? <Link href={c.href} className="tap-area hover:text-white hover:underline">{fr(c.name)}</Link> : <span aria-current="page">{fr(c.name)}</span>}
                </span>
              ))}
            </nav>
            <h1 className="max-w-3xl text-[length:clamp(32px,5vw,56px)] font-extrabold leading-[1.04] tracking-[-0.045em]">{fr(`Location de chalet ${region.headingName ? `· ${region.headingName}` : place}`)}</h1>
            <div className="mt-8 w-full max-w-3xl"><SearchBar initialRegion={region.dbValue} /></div>
          </div>
        </section>

        {/* ── 2. Intro « réponse directe » et chiffres clés ── */}
        <header className={`${WRAP} pt-10`}>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start">
            <div>
            <h2 className="mb-5 max-w-[30ch] text-balance text-[length:clamp(26px,3.2vw,40px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr(`Louer un chalet ${place}, directement avec le propriétaire`)}</h2>
            {stats.count > 0 ? (
              <p className="max-w-[62ch] text-[17px] leading-relaxed text-[var(--fg-2)]">
                {fr("Kabanalouer compte ")}
                <strong className="font-bold text-[var(--fg-1)]">{fr(`${stats.count} ${chalets(stats.count)} à louer ${place}`)}</strong>
                {topCities.length > 0 && fr(`, surtout à ${joinFr(topCities)}`)}
                {fr(". ")}
                {stats.prixMin !== null && (
                  <>
                    {fr("Les prix de départ commencent à ")}
                    <strong className="font-bold text-[var(--fg-1)]">{fr(`${frInt(stats.prixMin)} $/nuit`)}</strong>
                    {stats.prixMedian !== null && fr(` (prix médian de ${frInt(Math.round(stats.prixMedian))} $)`)}
                    {fr(". ")}
                  </>
                )}
                {drive && fr(`${upperFirst(regionSubject)} ${plural ? "sont" : "est"} à environ ${formatDrive(drive.minutes)} de ${drive.origin}. `)}
                {nSpa + nEau > 0 && fr(`${[nSpa > 0 ? `${nSpa} ${chalets(nSpa)} ${nSpa === 1 ? "a" : "ont"} un spa` : "", nEau > 0 ? `${nEau} ${nEau === 1 ? "est" : "sont"} au bord de l'eau` : ""].filter(Boolean).join(" et ")}. `)}
                {fr("Vous écrivez directement au propriétaire, sans frais de service.")}
              </p>
            ) : (
              <p className="max-w-[62ch] text-[17px] leading-relaxed text-[var(--fg-2)]">{fr(`Aucun chalet n'est encore inscrit ${place}. Vous écrivez directement au propriétaire, sans frais de service, dans les autres régions.`)}</p>
            )}
            </div>
            <dl className="grid grid-cols-2 gap-3">
              {tiles.map((t) => (
                <div key={t.label} className="rounded-[var(--radius-lg)] bg-[var(--bg-surface-alt)] p-4">
                  <dd className="text-[26px] font-extrabold leading-none tracking-[-0.03em] text-[var(--fg-1)]">{t.value}</dd>
                  <dt className="mt-1.5 text-[13px] font-normal leading-snug text-[var(--fg-3)]">{fr(t.label)}</dt>
                </div>
              ))}
            </dl>
          </div>
        </header>

        {/* ── 3. Grille de 24 fiches ── */}
        {picked.length > 0 && (
          <section className={`${WRAP} mt-8`} aria-label={fr("Chalets")}>
            <h2 className="text-[length:clamp(24px,2.8vw,34px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">
              {fr(`${filtered.length} ${chalets(filtered.length)}${active ? ` ${THEME_SUFFIX[active.key]}` : ""} ${place}`)}
            </h2>
            {chips.length > 0 && (
              <div className="-mx-[clamp(16px,4vw,56px)] mt-5 flex flex-nowrap items-center gap-2 overflow-x-auto px-[clamp(16px,4vw,56px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={fr("Types de chalets")}>
                <Link href={here} scroll={false} className={`${CHIP} ${active ? CHIP_IDLE : CHIP_ACTIVE}`} aria-current={active ? undefined : "true"}>{fr(`Tous · ${stats.count}`)}</Link>
                {chips.map((c) => (
                  <Link key={c.key} href={`${here}?theme=${c.slug}`} scroll={false} className={`${CHIP} ${active?.key === c.key ? CHIP_ACTIVE : CHIP_IDLE}`} aria-current={active?.key === c.key ? "true" : undefined}>
                    {fr(`${c.label} · ${c.n}`)}
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {picked.map((r) => <ListingCard key={r.id} listing={toCardListing(r, en)} />)}
            </div>
            <div className="mt-10 flex flex-col items-center gap-4 text-center">
              <p className="text-sm text-[var(--fg-3)]">{fr(`${picked.length} sur ${filtered.length} ${chalets(filtered.length)}`)}</p>
              <Link href={buttonHref} className="rounded-[var(--radius-sm)] bg-[var(--fg-1)] px-7 py-[15px] text-[15px] font-bold text-white hover:opacity-90">
                {fr(`Voir les ${filtered.length} ${chalets(filtered.length)}${active ? ` ${THEME_SUFFIX[active.key]}` : ""} ${region.genitive}`)}
              </Link>
            </div>
          </section>
        )}

        {/* ── 4. Secteurs ── */}
        {stats.bySector.length >= 2 && (
          <section className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--fg-3)]">{fr("Secteurs")}</p>
            <h2 className="mt-2 text-[length:clamp(26px,3.2vw,40px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr(`Où louer un chalet ${place} ?`)}</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {stats.bySector.map((s) => {
                const d = driveRange(s.cities.map((c) => ({ regionSlug: region.slug, slug: c.slug })));
                const ideal = content?.sectors?.[s.sector.slug]?.idealFor;
                return (
                  <article key={s.sector.slug} className="rounded-[16px] bg-[var(--bg-surface-alt)] p-6">
                    <h3 className="text-lg font-bold leading-snug text-[var(--fg-1)]">{en ? s.sector.nameEn : s.sector.name}</h3>
                    <p className="mt-2 text-sm text-[var(--fg-2)]">
                      {s.cities.slice(0, 4).map((c, i) => (
                        <span key={c.slug}>{i > 0 && ", "}{indexedCity(c.city) ? <Link href={cityPath(region, c.slug, locale)} className="font-semibold text-[var(--fg-1)] underline underline-offset-2">{c.city}</Link> : c.city}</span>
                      ))}
                    </p>
                    <p className="mt-3 text-base font-semibold text-[var(--fg-1)]">{fr(`${s.count} ${chalets(s.count)}${s.priceFrom !== null ? ` · dès ${frInt(s.priceFrom)} $` : ""}`)}</p>
                    {d && <p className="mt-1 text-sm text-[var(--fg-3)]">{fr(d.min === d.max ? `À environ ${formatDrive(d.min)} de ${d.origin}` : `De ${formatDrive(d.min)} à ${formatDrive(d.max)} de ${d.origin}`)}</p>}
                    {ideal && <p className="mt-3 text-base leading-relaxed text-[var(--fg-2)]">{fr(ideal)}</p>}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* ── 5. Tableau « Données Kabanalouer » ── */}
        {tableCities.length > 0 && (
          <section className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--fg-3)]">{fr("Données Kabanalouer")}</p>
            <h2 className="mt-2 text-[length:clamp(26px,3.2vw,40px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr(`Les villes ${region.genitive} en chiffres`)}</h2>
            <div className="mt-6 max-w-[860px] overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-1)]">
              <table className="w-full min-w-[520px] text-left text-sm sm:text-base">
                <caption className="sr-only">{fr(`Chalets par ville ${place}`)}</caption>
                <thead className="bg-[var(--bg-surface-alt)] text-xs uppercase tracking-[0.06em] text-[var(--fg-3)]">
                  <tr>
                    <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{fr("Ville")}</th>
                    <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{fr("Chalets")}</th>
                    <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{fr("Dès")}</th>
                    <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{fr("Avec spa")}</th>
                    <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{fr("Bord de l'eau")}</th>
                  </tr>
                </thead>
                <tbody>
                  {tableCities.map((c) => (
                    <tr key={c.slug} className="border-t border-[var(--border-1)]">
                      <th scope="row" className="px-3 py-3 font-semibold sm:px-4">{indexedCity(c.city) ? <Link href={cityPath(region, c.slug, locale)} className="tap-area text-[var(--fg-1)] underline-offset-2 hover:underline">{c.city}</Link> : c.city}</th>
                      <td className="px-3 py-3 tabular-nums sm:px-4">{c.count}</td>
                      <td className="px-3 py-3 tabular-nums sm:px-4">{c.priceFrom !== null ? fr(`${money(c.priceFrom, en)}/nuit`) : "—"}</td>
                      <td className="px-3 py-3 tabular-nums sm:px-4">{c.spa > 0 ? c.spa : "—"}</td>
                      <td className="px-3 py-3 tabular-nums sm:px-4">{c.eau > 0 ? c.eau : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-[var(--fg-3)]">{fr(`Prix de départ des fiches actives avec prix affiché. Mis à jour le ${updated}.`)}</p>
            {otherCities.length > 0 && (
              <p className="mt-2 text-sm text-[var(--fg-2)]">
                {fr(`Ailleurs ${place} :`)}{" "}
                {otherCities.map((c, i) => (
                  <span key={c.slug}>{i > 0 && ", "}{indexedCity(c.city) ? <Link href={cityPath(region, c.slug, locale)} className="font-semibold underline underline-offset-2">{c.city}</Link> : c.city}</span>
                ))}
              </p>
            )}
          </section>
        )}

        {/* ── 6. Saisons ── */}
        {content?.seasons && (
          <section className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
            <h2 className="text-[length:clamp(26px,3.2vw,40px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr(`${upperFirst(regionSubject)} au fil des saisons`)}</h2>
            <div className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
              {SEASONS.map((s) => {
                const links = s.themes.map((k) => ({ k: k as ThemeKey, l: link(k as ThemeKey) })).filter((x): x is { k: ThemeKey; l: NonNullable<ReturnType<typeof link>> } => !!x.l);
                return (
                  <div key={s.key}>
                    <h3 className="text-lg font-bold text-[var(--fg-1)]">{fr(s.label)}</h3>
                    <p className="mt-2 text-base leading-relaxed text-[var(--fg-2)]">{fr(content.seasons![s.key])}</p>
                    {links.length > 0 && (
                      <p className="mt-3 text-sm text-[var(--fg-2)]">
                        {fr("Chalets idéaux :")}{" "}
                        {links.map((x, i) => (
                          <span key={x.k}>{i > 0 && ", "}<Link href={x.l.href} className="font-semibold underline underline-offset-2">{loc(x.l.label)}</Link></span>
                        ))}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ── 7. FAQ ── */}
        {faq.length > 0 && (
          <section className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
            <h2 className="text-[length:clamp(24px,2.8vw,34px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr("Questions fréquentes")}</h2>
            <div className="mt-5 max-w-[820px] divide-y divide-[var(--border-1)] border-y border-[var(--border-1)]">
              {faq.map((f, i) => (
                <details key={f.q} className="group py-4" {...(i === 0 ? { open: true } : {})}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-[var(--fg-1)] [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span aria-hidden="true" className="text-xl text-[var(--fg-3)] transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-base leading-relaxed text-[var(--fg-2)]"><Rich text={f.a} /></p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* ── 8. Chalets par type ── */}
        {(() => {
          const links = activeThemesInRegion(comboIndex, region);
          return links.length > 0 ? (
            <section className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
              <h2 className="text-lg font-bold text-[var(--fg-1)]">{fr(`Chalets par type ${place}`)}</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {links.map((l) => (
                  <li key={l.theme.key}><Link href={comboPath(l.theme, region, null, en)} className={`${CHIP} ${CHIP_IDLE}`}>{`${comboLinkLabel(l, en, { withPlace: false })} · ${l.count}`}</Link></li>
                ))}
              </ul>
            </section>
          ) : null;
        })()}

        {/* ── 9. Explorer d'autres régions ── */}
        {otherRegions.length > 0 && (
          <section className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
            <h2 className="text-lg font-bold text-[var(--fg-1)]">{fr("Explorer d'autres régions")}</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {otherRegions.map(({ r, s }) => (
                <li key={r.slug}>
                  <Link href={regionPath(r, locale)} className="block rounded-[var(--radius-lg)] border border-[var(--border-1)] p-4 hover:border-charcoal-400">
                    <span className="block text-base font-bold text-[var(--fg-1)]">{rName(r)}</span>
                    <span className="mt-1 block text-sm text-[var(--fg-3)]">{fr(`${s.count} ${chalets(s.count)}${s.prixMin !== null ? ` · dès ${money(s.prixMin, en)}` : ""}`)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── 10. Bannière proprios ── */}
        <div className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
          <OwnersSlimBanner title={fr(`Votre chalet est ${place} ? Ajoutez-le gratuitement`)} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
