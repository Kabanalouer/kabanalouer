import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ListingCard from "@/components/ListingCard";
import OwnersSlimBanner from "@/components/chalets/OwnersSlimBanner";
import { frInt } from "@/lib/frTypography";
import { safeJsonLd } from "@/lib/jsonLd";
import { SITE_URL } from "@/lib/siteUrl";
import { buildListingPath } from "@/lib/listingUrl";
import { slugify } from "@/lib/slugify";
import type { RegionConfig } from "@/lib/regions";
import { getComboIndex } from "@/lib/comboLandings";
import { getCityGeo } from "@/content/geo/cities";
import { POIS } from "@/content/geo/pois";
import { getCityIntro } from "@/content/cities";
import { MIN_THEME_CHIP, PLACE_THEMES, formatDrive, isCityIndexed, km, nearestOrigin, pickGrid, type ThemeKey } from "@/lib/placeStats";
import { loadCityContext, regionPath, cityPath, regionPlace } from "@/lib/placeRouting";
import { CHIP, CHIP_ACTIVE, CHIP_IDLE, Rich, WRAP, localizeHref, plain, renderTranslated, type Tr } from "./ThemeLandingPage";
import { THEME_SUFFIX, chalets, fill, joinFr, money, searchHref, themeRegionLink, toCardListing } from "./placeShared";

// Page ville : /chalets/laurentides/mont-tremblant. La ville ET ses environs (à moins de 20 km) : les voyageurs qui cherchent
// « chalet Mont-Tremblant » acceptent un chalet à Lac-Supérieur ou à Mont-Blanc. Grille de la ville, grille « Autour », lieux à
// proximité avec distance, texte éditorial (villes destination), FAQ calculée. L'anglais est la traduction du français.

const POI_RADIUS_KM = 40;
const NEARBY_MAX = 12;
const CITY_MAX = 24;
const CITY_FIRST = 12;

export default async function CityLandingPage({ region, cityName, theme, locale = "fr" }: { region: RegionConfig; cityName: string; theme?: string; locale?: string }) {
  return renderTranslated(locale, (tr) => body({ region, cityName, theme, locale, tr }));
}

async function body({ region, cityName, theme, locale, tr }: { region: RegionConfig; cityName: string; theme?: string; locale: string; tr: Tr }) {
  const fr: Tr = tr;
  const en = locale === "en";
  const lp = (path: string) => localizeHref(path, locale);
  const [ctx, comboIndex] = await Promise.all([loadCityContext(region, cityName), getComboIndex()]);
  const { rows, nearby } = ctx;
  const citySlug = slugify(cityName);
  const geo = getCityGeo(region.slug, citySlug);
  const origin = nearestOrigin(geo);
  const place = regionPlace(region);
  const here = cityPath(region, citySlug, locale);
  const inCity = rows.filter((r) => r.region === region.dbValue && r.city === cityName);
  const sector = [...inCity, ...nearby.map((n) => n.row)];

  // ── Pastilles : thèmes présents (au moins 3 chalets dans la ville et ses environs) ──
  const minChip = Math.min(MIN_THEME_CHIP, 3);
  const chips = PLACE_THEMES.map((t) => ({ ...t, n: sector.filter(t.test).length })).filter((t) => t.n >= minChip).sort((a, b) => b.n - a.n);
  const active = chips.find((c) => c.slug === theme) ?? null;
  const cityList = active ? inCity.filter(active.test) : inCity;
  const nearList = active ? nearby.filter((n) => active.test(n.row)) : nearby;

  // ── Grilles : la ville (2 fiches par exploitant au plus dans les 12 premières), puis les environs par distance ──
  const first = pickGrid(cityList, CITY_FIRST);
  const firstIds = new Set(first.map((r) => r.id));
  const rest = cityList.filter((r) => !firstIds.has(r.id)).sort((a, b) => a.rank - b.rank || b.score - a.score || a.id.localeCompare(b.id)).slice(0, CITY_MAX - first.length);
  const cityGrid = [...first, ...rest];
  const nearGrid = nearList.slice(0, NEARBY_MAX);

  // ── Villes voisines (nombre de fiches à moins de 20 km, puis distance) ──
  const neighbours = (() => {
    const m = new Map<string, { city: string; count: number; km: number }>();
    for (const n of nearby) {
      const city = n.row.city;
      if (!city) continue;
      const k = `${n.row.region}|${city}`;
      const cur = m.get(k);
      if (cur) {
        cur.count += 1;
        cur.km = Math.min(cur.km, n.km);
      } else m.set(k, { city, count: 1, km: n.km });
    }
    return [...m.values()].sort((a, b) => b.count - a.count || a.km - b.km || a.city.localeCompare(b.city, "fr"));
  })();
  const voisines = neighbours.slice(0, 2).map((n) => n.city);

  // ── Prix, route, lieux à proximité ──
  const sectorPrices = sector.filter((r) => !r.priceOnRequest && r.price > 0).map((r) => r.price);
  const prixMin = sectorPrices.length ? Math.min(...sectorPrices) : null;
  const center = geo
    ? { lat: geo.lat, lng: geo.lng }
    : (() => {
        const pts = inCity.filter((r) => r.lat !== null && r.lng !== null);
        return pts.length ? { lat: pts.reduce((s, r) => s + (r.lat as number), 0) / pts.length, lng: pts.reduce((s, r) => s + (r.lng as number), 0) / pts.length } : null;
      })();
  const pois = center ? Object.values(POIS).flat().map((p) => ({ p, d: km(center, p) })).filter((x) => x.d <= POI_RADIUS_KM).sort((a, b) => a.d - b.d) : [];
  const mainPoi = pois[0];

  // ── Texte éditorial (villes destination indexées) ──
  const introRaw = getCityIntro(region.slug, citySlug);
  const intro = introRaw
    ? fill(
        introRaw
          .replace(" et {nEnv} autres à moins de 20 km, notamment à {voisines}", nearby.length === 0 ? "" : voisines.length === 0 ? " et {nEnv} autres à moins de 20 km" : " et {nEnv} autres à moins de 20 km, notamment à {voisines}")
          .replace(/\{nVille\} chalets?/, `${inCity.length} ${chalets(inCity.length)}`)
          .replace("{nEnv} autres", nearby.length === 1 ? "1 autre" : `${nearby.length} autres`),
        { nEnv: String(nearby.length), voisines: joinFr(voisines) }
      )
    : null;

  // ── FAQ (4 questions, calculées) ──
  const count = (rs: typeof sector, k: ThemeKey) => rs.filter(PLACE_THEMES.find((t) => t.key === k)!.test).length;
  const nSpa = count(inCity, "spa"), nEau = count(inCity, "eau"), nChiens = count(inCity, "chiens");
  const aSpa = count(sector, "spa"), aEau = count(sector, "eau"), aChiens = count(sector, "chiens");
  const neighbourText = neighbours.slice(0, 4).map((n) => `${n.city} (${n.count})`);
  const regionLink = (key: ThemeKey, text: string) => {
    const l = themeRegionLink(comboIndex, region, key, en);
    return l ? `[${text}](${l.hrefFr})` : text;
  };
  const faqRaw: ({ q: string; a: string } | null)[] = [
    prixMin !== null
      ? {
          q: `Combien coûte la location d'un chalet à ${cityName} ?`,
          a: `Les prix de départ commencent à ${frInt(prixMin)} $ la nuit à ${cityName} et dans les environs. Les prix montent pendant le temps des Fêtes et la semaine de relâche. Le propriétaire confirme le prix final pour vos dates.`,
        }
      : null,
    nearby.length > 0
      ? {
          q: `Y a-t-il des chalets autour de ${cityName} ?`,
          a: `Oui : ${nearby.length} ${chalets(nearby.length)} à moins de 20 km, notamment à ${joinFr(neighbourText)}. La distance est à vol d'oiseau, depuis le centre de ${cityName}.`,
        }
      : null,
    aSpa + aEau + aChiens > 0
      ? {
          q: `Y a-t-il des chalets avec spa, au bord de l'eau ou qui acceptent les chiens à ${cityName} ?`,
          a: `À ${cityName} : ${nSpa} avec spa, ${nEau} au bord de l'eau et ${nChiens} qui acceptent les chiens. Avec les environs : ${aSpa}, ${aEau} et ${aChiens}. ${[aSpa > 0 ? regionLink("spa", `Chalets avec spa ${place}`) : "", aEau > 0 ? regionLink("eau", `Chalets au bord de l'eau ${place}`) : "", aChiens > 0 ? regionLink("chiens", `Chalets qui acceptent les chiens ${place}`) : ""].filter(Boolean).join(" · ")}`,
        }
      : null,
    origin || mainPoi
      ? {
          q: `À quelle distance de ${origin?.origin ?? "la ville"} et des attraits est ${cityName} ?`,
          a: `${origin ? `${cityName} est à environ ${formatDrive(origin.minutes)} de ${origin.origin} en voiture (temps indicatif, hors circulation). ` : ""}${mainPoi ? `Le lieu le plus proche de la liste est ${mainPoi.p.name}, à ${Math.round(mainPoi.d)} km à vol d'oiseau.` : ""}`.trim(),
        }
      : null,
  ];
  const faq = faqRaw.filter((f): f is { q: string; a: string } => !!f).map((f) => ({ q: fr(f.q), a: fr(f.a) }));

  // ── Autres villes indexées de la région ──
  const sameRegionIndexed = [...new Set(rows.filter((r) => r.region === region.dbValue && r.city && r.city !== cityName).map((r) => r.city as string))]
    .filter((c) => isCityIndexed(rows, region, c))
    .map((c) => ({ city: c, count: rows.filter((r) => r.region === region.dbValue && r.city === c).length }))
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city, "fr"))
    .slice(0, 12);

  // ── JSON-LD ──
  const crumbs = [
    { name: "Location de chalet au Québec", href: lp("/") },
    { name: "Chalets", href: lp("/chalets") },
    { name: region.name, href: regionPath(region, locale) },
    { name: cityName, href: here },
  ];
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: fr(c.name), item: `${SITE_URL}${c.href}` })) },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: cityGrid.map((r, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE_URL}${buildListingPath({ region: r.region, city: r.city, listing_number: r.listingNumber, custom_slug: r.customSlug }, en ? "en" : "fr") ?? lp(`/chalets/${r.id}`)}`,
        name: en && r.titleEn ? r.titleEn : r.title,
      })),
    },
    ...(faq.length > 0 ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plain(f.a) } })) }] : []),
    {
      "@context": "https://schema.org",
      "@type": "Place",
      name: cityName,
      url: `${SITE_URL}${here}`,
      ...(center ? { geo: { "@type": "GeoCoordinates", latitude: Number(center.lat.toFixed(4)), longitude: Number(center.lng.toFixed(4)) } } : {}),
      containedInPlace: { "@type": "Place", name: en ? region.nameEn : region.name, url: `${SITE_URL}${regionPath(region, locale)}` },
    },
  ];

  const tiles = [
    { value: String(sector.length), label: "chalets dans le secteur" },
    prixMin !== null ? { value: money(prixMin, en), label: "prix le plus bas, par nuit" } : null,
    origin ? { value: formatDrive(origin.minutes), label: `de ${origin.origin}, en voiture` } : null,
  ].filter((t): t is { value: string; label: string } => !!t);

  const buttonHref = lp(searchHref(region, cityName, active ? active.key : null));

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 pb-16">
        {jsonLd.map((d, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(d) }} />
        ))}

        {/* ── 1. En-tête compact ── */}
        <header className={`${WRAP} pt-6`}>
          <nav aria-label={fr("Fil d'Ariane")} className="text-sm text-[var(--fg-3)]">
            <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
              {crumbs.map((c, i) => (
                <li key={c.href + i} className="flex items-center gap-1.5">
                  {i > 0 && <span aria-hidden="true">›</span>}
                  {i < crumbs.length - 1 ? <Link href={c.href} className="tap-area hover:underline">{fr(c.name)}</Link> : <span aria-current="page" className="text-[var(--fg-2)]">{fr(c.name)}</span>}
                </li>
              ))}
            </ol>
          </nav>

          <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-end">
            <div>
              <h1 className="text-[length:clamp(34px,5vw,60px)] font-extrabold leading-[1.02] tracking-[-0.045em] text-[var(--fg-1)]">{fr(`Location de chalet à ${cityName}`)}</h1>
              <p className="mt-5 max-w-[62ch] text-[17px] leading-relaxed text-[var(--fg-2)]">
                {fr("Kabanalouer compte ")}
                <strong className="font-bold text-[var(--fg-1)]">{fr(`${inCity.length} ${chalets(inCity.length)} à louer à ${cityName}`)}</strong>
                {nearby.length > 0 && fr(` et ${nearby.length} ${nearby.length === 1 ? "autre" : "autres"} à moins de 20 km${voisines.length > 0 ? `, notamment à ${joinFr(voisines)}` : ""}`)}
                {fr(". ")}
                {prixMin !== null && (
                  <>
                    {fr("Les prix de départ commencent à ")}
                    <strong className="font-bold text-[var(--fg-1)]">{fr(`${frInt(prixMin)} $/nuit`)}</strong>
                    {fr(". ")}
                  </>
                )}
                {origin && fr(`${cityName} est à environ ${formatDrive(origin.minutes)} de ${origin.origin}${mainPoi ? `, à ${Math.round(mainPoi.d)} km de ${mainPoi.p.name}` : ""}. `)}
                {fr("Vous écrivez directement au propriétaire, sans frais de service.")}
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-3">
              {tiles.map((t) => (
                <div key={t.label} className="rounded-[var(--radius-lg)] bg-[var(--bg-surface-alt)] p-4">
                  <dd className="text-[24px] font-extrabold leading-none tracking-[-0.03em] text-[var(--fg-1)]">{t.value}</dd>
                  <dt className="mt-1.5 text-[13px] font-normal leading-snug text-[var(--fg-3)]">{fr(t.label)}</dt>
                </div>
              ))}
            </dl>
          </div>

          {chips.length > 0 && cityGrid.length === 0 && (
            <div className="-mx-[clamp(16px,4vw,56px)] mt-7 flex flex-nowrap items-center gap-2 overflow-x-auto px-[clamp(16px,4vw,56px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={fr("Types de chalets")}>
              <Link href={here} scroll={false} className={`${CHIP} ${active ? CHIP_IDLE : CHIP_ACTIVE}`} aria-current={active ? undefined : "true"}>{fr("Tous")}</Link>
              {chips.map((c) => (
                <Link key={c.key} href={`${here}?theme=${c.slug}`} scroll={false} className={`${CHIP} ${active?.key === c.key ? CHIP_ACTIVE : CHIP_IDLE}`} aria-current={active?.key === c.key ? "true" : undefined}>
                  {fr(`${c.label} · ${c.n}`)}
                </Link>
              ))}
            </div>
          )}
        </header>

        {/* ── 2. Grille « À {ville} » ── */}
        {cityGrid.length > 0 && (
          <section className={`${WRAP} mt-8`} aria-label={fr("Chalets")}>
            <h2 className="text-[length:clamp(24px,2.8vw,34px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr(`À ${cityName}${active ? ` : ${THEME_SUFFIX[active.key]}` : ""}`)}</h2>
            {chips.length > 0 && (
              <div className="-mx-[clamp(16px,4vw,56px)] mt-5 flex flex-nowrap items-center gap-2 overflow-x-auto px-[clamp(16px,4vw,56px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={fr("Types de chalets")}>
                <Link href={here} scroll={false} className={`${CHIP} ${active ? CHIP_IDLE : CHIP_ACTIVE}`} aria-current={active ? undefined : "true"}>{fr("Tous")}</Link>
                {chips.map((c) => (
                  <Link key={c.key} href={`${here}?theme=${c.slug}`} scroll={false} className={`${CHIP} ${active?.key === c.key ? CHIP_ACTIVE : CHIP_IDLE}`} aria-current={active?.key === c.key ? "true" : undefined}>
                    {fr(`${c.label} · ${c.n}`)}
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {cityGrid.map((r) => <ListingCard key={r.id} listing={toCardListing(r, en)} />)}
            </div>
            {cityList.length > cityGrid.length && (
              <div className="mt-8 text-center">
                <Link href={buttonHref} className="rounded-[var(--radius-sm)] bg-[var(--fg-1)] px-7 py-[15px] text-[15px] font-bold text-white hover:opacity-90">{fr(`Voir les ${cityList.length} ${chalets(cityList.length)} à ${cityName}`)}</Link>
              </div>
            )}
          </section>
        )}

        {/* ── 3. Grille « Autour de {ville} » ── */}
        {nearGrid.length > 0 && (
          <section className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
            <h2 className="text-[length:clamp(24px,2.8vw,34px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr(`Autour de ${cityName}`)}</h2>
            <p className="mt-3 max-w-[70ch] text-base text-[var(--fg-2)]">{fr("Chalets à moins de 20 km, à vol d'oiseau depuis le centre de la ville, du plus près au plus loin.")}</p>
            <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {nearGrid.map((n) => (
                <div key={n.row.id} className="relative">
                  <ListingCard listing={toCardListing(n.row, en)} />
                  <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-[var(--radius-pill)] bg-white/[0.94] px-3 py-1 text-[13px] font-semibold text-[var(--fg-1)]">
                    {fr(`à ${Math.max(1, Math.round(n.km))} km`)}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-8 text-sm text-[var(--fg-2)]">
              <Link href={regionPath(region, locale)} className="font-semibold underline underline-offset-2">{fr(`Voir tous les chalets ${place}`)}</Link>
            </p>
          </section>
        )}

        {/* ── 4. À proximité ── */}
        {pois.length > 0 && (
          <section className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--fg-3)]">{fr("À proximité")}</p>
            <h2 className="mt-2 text-[length:clamp(24px,2.8vw,34px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr(`Lieux à moins de 40 km de ${cityName}`)}</h2>
            <ul className="mt-5 max-w-[640px] divide-y divide-[var(--border-1)] border-y border-[var(--border-1)]">
              {pois.map(({ p, d }) => (
                <li key={p.name} className="flex items-baseline justify-between gap-4 py-3 text-base">
                  <a href={p.source} target="_blank" rel="nofollow noopener noreferrer" className="font-semibold text-[var(--fg-1)] underline-offset-2 hover:underline">{en && p.nameEn ? p.nameEn : p.name}</a>
                  <span className="shrink-0 text-sm text-[var(--fg-3)]">{`${Math.max(1, Math.round(d))} km`}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-[var(--fg-3)]">{fr("Distances à vol d'oiseau depuis le centre de la ville, arrondies au kilomètre.")}</p>
          </section>
        )}

        {/* ── 5. Texte éditorial (villes destination) ── */}
        {intro && (
          <section className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
            <h2 className="text-[length:clamp(24px,2.8vw,34px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr(`Louer un chalet à ${cityName}`)}</h2>
            <p className="mt-4 max-w-[70ch] text-base leading-relaxed text-[var(--fg-2)]">{fr(intro)}</p>
          </section>
        )}

        {/* ── 6. FAQ ── */}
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

        {/* ── 7. Autres villes indexées de la région ── */}
        {sameRegionIndexed.length > 0 && (
          <section className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
            <h2 className="text-lg font-bold text-[var(--fg-1)]">{fr(`Autres villes ${place}`)}</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {sameRegionIndexed.map((c) => (
                <li key={c.city}><Link href={cityPath(region, slugify(c.city), locale)} className={`${CHIP} ${CHIP_IDLE}`}>{`${c.city} · ${c.count}`}</Link></li>
              ))}
            </ul>
          </section>
        )}

        {/* ── 8. Bannière proprios ── */}
        <div className={`${WRAP} mt-[clamp(64px,8vw,96px)]`}>
          <OwnersSlimBanner title={fr(`Votre chalet est à ${cityName} ? Ajoutez-le gratuitement`)} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
