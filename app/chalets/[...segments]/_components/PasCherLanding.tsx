import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ListingCard, { type Listing } from "@/components/ListingCard";
import OwnersSlimBanner from "@/components/chalets/OwnersSlimBanner";
import { fr, frInt } from "@/lib/frTypography";
import { safeJsonLd } from "@/lib/jsonLd";
import { SITE_URL } from "@/lib/siteUrl";
import { buildListingPath } from "@/lib/listingUrl";
import { getRegionByDbValue } from "@/lib/regions";
import { comboLinkLabel, comboPath, activeThemesInRegion, getComboIndex, COMBO_THEMES, MIN_LISTINGS_FOR_COMBO } from "@/lib/comboLandings";
import { formatPromoLines } from "@/lib/promoLabel";
import {
  DEALS_FILTERS, DEALS_MAX_OFFERS, DEALS_SITE_SUB_PREFIX, MIN_LISTINGS_CHIP,
  groupOffers, isAffordable, isDealsRegionIndexed, median, perPerson, pickCheapest,
  type DealOffer, type DealRow,
} from "@/lib/dealsStats";
import { dealsPath, dealsPlace, type DealsScope } from "@/lib/dealsRouting";
import { dealsContent } from "@/content/themes/pas-cher";
import type { ThemeFaqItem } from "@/content/themes/types";
import { CHIP, CHIP_ACTIVE, CHIP_IDLE, Rich, WRAP, localizeHref, plain, renderTranslated, type Tr } from "./ThemeLandingPage";

// Page /chalets/pas-cher[/région] · /en/cabins/deals[/région] : même gabarit visuel que les autres pages thème, avec sa propre
// logique de sélection (voir lib/dealsStats.ts) : les chalets les moins chers, puis les promos en cours regroupées par offre.
// L'anglais est la traduction du français (rendu en deux passes, voir renderTranslated).

const upperFirst = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const joinFr = (items: string[]) => (items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`);
const withArticle = (genitive: string) =>
  genitive.replace(/^des /, "les ").replace(/^de la /, "la ").replace(/^du /, "le ").replace(/^de l'/, "l'").replace(/^d'/, "").replace(/^de /, "");
const fill = (text: string, vars: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

function toCardListing(r: DealRow, en: boolean): Listing {
  return {
    id: r.id,
    title: en && r.titleEn ? r.titleEn : r.title,
    region: r.region,
    city: r.city,
    listing_number: r.listingNumber,
    custom_slug: r.customSlug,
    price: r.price,
    priceOnRequest: r.priceOnRequest,
    capacity: r.capacity,
    bedrooms: r.bedrooms,
    photos: r.photos,
    tags: [],
    hasPromo: !!r.promo,
    promoData: r.promo,
  };
}

const longDate = (iso: string, locale: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(locale === "en" ? "en-CA" : "fr-CA", { day: "numeric", month: "long" });

export default async function PasCherLanding({ scope, filtre, locale = "fr" }: { scope: DealsScope; filtre?: string; locale?: string }) {
  return renderTranslated(locale, (tr) => body({ scope, filtre, locale, tr }));
}

async function body({ scope, filtre, locale, tr }: { scope: DealsScope; filtre?: string; locale: string; tr: Tr }) {
  const fr: Tr = tr;
  const en = locale === "en";
  const lp = (path: string) => localizeHref(path, locale);
  const loc = (text: string) => (en ? text : fr(text));
  const money = (n: number) => (en ? `$${n.toLocaleString("en-CA")}` : `${frInt(n)} $`);
  const { region, rows, stats, national } = scope;
  const level = region ? "region" : "national";
  const place = dealsPlace(region);
  const here = dealsPath(region, locale);
  const rName = (db: string) => (en ? getRegionByDbValue(db)?.nameEn : getRegionByDbValue(db)?.name) ?? db;
  const content = dealsContent;

  // ── Listes ──
  const scoped = region ? rows.filter((r) => r.region === region.dbValue) : rows;
  const abordables = scoped.filter(isAffordable);
  const withPromo = scoped.filter((r) => r.promo);
  const chips = DEALS_FILTERS
    .map((f) => ({ ...f, n: (f.kind === "promo" ? withPromo : abordables).filter(f.test).length }))
    .filter((f) => f.n >= MIN_LISTINGS_CHIP);
  const active = chips.find((c) => c.key === filtre) ?? null;
  const showCheapest = active?.kind !== "promo";
  const listA = active?.kind === "price" ? abordables.filter(active.test) : abordables;
  const listB = active ? withPromo.filter(active.test) : withPromo;
  const picked = pickCheapest(listA);
  const offers = groupOffers(listB);
  const shownOffers = offers.slice(0, DEALS_MAX_OFFERS);

  const searchBase = `/chalets?${new URLSearchParams({ theme: "pas-cher", ...(region ? { region: region.dbValue } : {}) }).toString()}`;
  const buttonHref = lp(active?.kind === "price" ? `${searchBase}&sub=${active.key}` : searchBase);
  const offerHref = (o: DealOffer) => {
    const site = o.rows[0].ownerLabel;
    const sub = site ? `${DEALS_SITE_SUB_PREFIX}${site}|${o.end ?? ""}|${o.promo.value}` : "promo";
    return lp(`${searchBase}&sub=${encodeURIComponent(sub)}`);
  };

  // ── Variables des textes ──
  const nAb = stats.nAbordables;
  const ppMin = stats.prixParPersMin !== null ? Math.ceil(stats.prixParPersMin) : null;
  const lowRegions = national.byRegion
    .filter((r) => r.count >= 3 && r.owners >= 2)
    .sort((a, b) => (a.priceMedian ?? 1e9) - (b.priceMedian ?? 1e9) || b.count - a.count)
    .slice(0, 2);
  const pt = stats.nPromosParType;
  const promoBits = [
    pt.nuitGratuite > 0 ? `${pt.nuitGratuite} ${pt.nuitGratuite === 1 ? "offre" : "offres"} de nuit gratuite` : "",
    pt.rabais > 0 ? `${pt.rabais} rabais` : "",
    pt.derniereMinute > 0 ? `${pt.derniereMinute} ${pt.derniereMinute === 1 ? "promo" : "promos"} de dernière minute` : "",
  ].filter(Boolean);
  const cheapCities = stats.byCity.slice(0, 3);
  const m1 = Math.round(lowRegions[0]?.priceMedian ?? 0);
  const m2 = Math.round(lowRegions[1]?.priceMedian ?? 0);
  const vars: Record<string, string> = {
    prixMin: stats.prixMin !== null ? frInt(stats.prixMin) : "",
    nAbordables: String(nAb),
    chaletsAbordables: nAb === 1 ? "chalet" : "chalets",
    seLouent: nAb === 1 ? "se loue" : "se louent",
    prixMedianAbordables: stats.prixMedianAbordables !== null ? frInt(Math.round(stats.prixMedianAbordables)) : "",
    prixParPersMin: ppMin !== null ? frInt(ppMin) : "",
    regionsBas: lowRegions.length >= 2 ? upperFirst(joinFr(lowRegions.map((r) => withArticle(getRegionByDbValue(r.region)?.genitive ?? r.region)))) : "",
    prixRegionsBas: lowRegions.length >= 2 ? (m1 === m2 ? `${frInt(m1)} $` : `${frInt(m1)} $ et ${frInt(m2)} $`) : "",
    promosPhrase: promoBits.length > 0 ? `${level === "region" ? "En ce moment : " : ""}${joinFr(promoBits)}` : "",
    nExploitantsPromo: String(stats.nExploitantsPromo),
    proprios: stats.nExploitantsPromo === 1 ? "propriétaire" : "propriétaires",
    lieu: place,
    lieuMaj: upperFirst(place),
    villesBas: cheapCities.length >= 2 ? `Les prix de départ les plus bas se trouvent à ${joinFr(cheapCities.map((c) => `${c.city} (dès ${frInt(c.priceFrom)} $)`))}.` : "",
  };
  const faqSource: ThemeFaqItem[] = content.faq[level];
  const faq = faqSource
    .filter((f) => (f.needs ?? []).every((k) => vars[k]))
    .map((f) => ({ q: fr(fill(f.q, vars)), a: fr(fill(f.a, vars)) }));

  // ── Tableau ──
  const tableRows =
    level === "national"
      ? national.byRegion
          .filter((r) => r.count >= 3)
          .map((r) => ({ label: rName(r.region), href: dealsPath(getRegionByDbValue(r.region), locale), linked: isDealsRegionIndexed(rows, r.region), count: r.count, from: r.priceFrom, median: r.priceMedian }))
      : stats.byCity.slice(0, 8).map((c) => {
          const rs = abordables.filter((r) => r.city === c.city);
          return { label: c.city, href: "", linked: false, count: c.count, from: c.priceFrom, median: median(rs.map((r) => r.price)) };
        });
  const tablePara =
    level === "national"
      ? lowRegions.length >= 2
        ? `${upperFirst(joinFr(lowRegions.map((r) => withArticle(getRegionByDbValue(r.region)?.genitive ?? r.region))))} affichent les prix médians les plus bas : ${m1 === m2 ? `${frInt(m1)} $` : `${frInt(m1)} $ et ${frInt(m2)} $`} la nuit.`
        : "Chalets à petit prix par région :"
      : `Voici les villes ${place} où l'on trouve des chalets à petit prix, classées par prix de départ.`;

  // ── Autres thèmes ──
  const comboIndex = await getComboIndex();
  const otherThemes: { label: string; href: string }[] = [];
  if (!region) {
    for (const ct of COMBO_THEMES) {
      const total = Object.values(comboIndex.region).reduce((s, r) => s + (r[ct.key] ?? 0), 0);
      if (total >= MIN_LISTINGS_FOR_COMBO) otherThemes.push({ label: en ? ct.linkEn : ct.linkFr, href: en ? ct.parentPathEn : ct.parentPathFr });
    }
  } else {
    for (const l of activeThemesInRegion(comboIndex, region)) otherThemes.push({ label: comboLinkLabel(l, en, { withPlace: false }), href: comboPath(l.theme, l.region, l.city, en) });
  }

  // ── JSON-LD ──
  const crumbs = [
    { name: "Location de chalet au Québec", href: lp("/") },
    { name: "Chalets", href: lp("/chalets") },
    { name: content.breadcrumbLabel, href: dealsPath(undefined, locale) },
    ...(region ? [{ name: region.name, href: here }] : []),
  ];
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: fr(c.name), item: `${SITE_URL}${c.href}` })),
    },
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
    ...(faq.length > 0
      ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plain(f.a) } })) }]
      : []),
  ];

  const updated = new Date(stats.updatedAt).toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" });
  const tiles = [
    stats.prixMin !== null ? { value: money(stats.prixMin), label: "prix de départ le plus bas" } : null,
    ppMin !== null ? { value: money(ppMin), label: "par personne par nuit" } : null,
    { value: String(nAb), label: "chalets à petit prix" },
    stats.nPromos > 0 ? { value: String(stats.nPromos), label: "en promo" } : null,
  ].filter((t): t is { value: string; label: string } => !!t);

  const cardWithPerson = (r: DealRow, i: number) => {
    const pp = perPerson(r);
    return (
      <div key={r.id}>
        <ListingCard listing={toCardListing(r, en)} priority={i < 4} />
        {pp !== null && <p className="mt-1 text-[13px] text-[var(--fg-3)]">{fr(`soit ${money(Math.round(pp))} par personne`)}</p>}
      </div>
    );
  };

  const promoLines = (o: DealOffer) => formatPromoLines({ ...o.promo, start_date: o.start ?? o.promo.start_date }, locale);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 pb-16">
        {jsonLd.map((d, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(d) }} />
        ))}

        {/* ── 1. En-tête ── */}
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
              <h1 className="text-[length:clamp(34px,5vw,60px)] font-extrabold leading-[1.02] tracking-[-0.045em] text-[var(--fg-1)]">
                {fr(`${content.h1Base} ${place}`)}
              </h1>
              <p className="mt-5 max-w-[62ch] text-[17px] leading-relaxed text-[var(--fg-2)]">
                {fr("Sur Kabanalouer, ")}
                <strong className="font-bold text-[var(--fg-1)]">{fr(`${nAb} ${nAb === 1 ? "chalet" : "chalets"}`)}</strong>
                {fr(` ${nAb === 1 ? "se loue" : "se louent"} à petit prix ${place}`)}
                {stats.prixMin !== null && (
                  <>
                    {fr(", ")}
                    <strong className="font-bold text-[var(--fg-1)]">{fr(`dès ${frInt(stats.prixMin)} $/nuit`)}</strong>
                  </>
                )}
                {fr(". ")}
                {ppMin !== null && (
                  <>
                    {fr("Pour un groupe, le prix descend à ")}
                    <strong className="font-bold text-[var(--fg-1)]">{fr(`${frInt(ppMin)} $ par personne par nuit`)}</strong>
                    {fr(". ")}
                  </>
                )}
                {stats.nPromos > 0 && fr(`${stats.nPromos} ${stats.nPromos === 1 ? "chalet a" : "chalets ont"} aussi une promo en ce moment : nuit gratuite, rabais ou dernière minute. `)}
                {fr(`Comme vous écrivez directement au propriétaire, il n'y a aucuns frais de service en plus. Mis à jour le ${updated}.`)}
              </p>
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

          {chips.length > 0 && (
            <div className="-mx-[clamp(16px,4vw,56px)] mt-7 flex flex-nowrap items-center gap-2 overflow-x-auto px-[clamp(16px,4vw,56px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={fr("Sous-catégories")}>
              <Link href={here} scroll={false} className={`${CHIP} ${active ? CHIP_IDLE : CHIP_ACTIVE}`} aria-current={active ? undefined : "true"}>
                {fr("Tous")}
              </Link>
              {chips.map((c) => (
                <Link key={c.key} href={`${here}?filtre=${c.key}`} scroll={false} className={`${CHIP} ${active?.key === c.key ? CHIP_ACTIVE : CHIP_IDLE}`} aria-current={active?.key === c.key ? "true" : undefined}>
                  {fr(`${c.label} · ${c.n}`)}
                </Link>
              ))}
            </div>
          )}
        </header>

        {/* ── 2. Les chalets les moins chers ── */}
        {showCheapest && picked.length > 0 && (
          <section className={`${WRAP} mt-8`} aria-label={fr("Chalets")}>
            <h2 className="text-[length:clamp(24px,2.8vw,34px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr("Les chalets les moins chers en ce moment")}</h2>
            <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{picked.map(cardWithPerson)}</div>
            <div className="mt-10 flex flex-col items-center gap-4 text-center">
              <p className="text-sm text-[var(--fg-3)]">{fr(`${picked.length} sur ${listA.length} chalets`)}</p>
              <Link href={buttonHref} className="rounded-[var(--radius-sm)] bg-[var(--fg-1)] px-7 py-[15px] text-[15px] font-bold text-white hover:opacity-90">
                {fr(`Voir les ${listA.length} ${listA.length === 1 ? "chalet" : "chalets"} à petit prix${active?.kind === "price" ? ` ${active.suffix}` : ""}`)}
              </Link>
            </div>
          </section>
        )}

        {/* ── 3. Les promos en cours ── */}
        {shownOffers.length > 0 && (
          <section className={`${WRAP} mt-16`}>
            <h2 className="text-[length:clamp(24px,2.8vw,34px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr("Les promos en cours")}</h2>
            <p className="mt-3 max-w-[70ch] text-base text-[var(--fg-2)]">{fr("Les offres qui se terminent le plus tôt d'abord. Chaque promo indique ses conditions et sa date de fin.")}</p>
            <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {shownOffers.map((o, i) => {
                const lines = promoLines(o);
                const endText = o.end ? (en ? `Ends ${longDate(o.end, locale)}` : `Se termine le ${longDate(o.end, locale)}`) : null;
                if (o.rows.length === 1) {
                  const r = o.rows[0];
                  return (
                    <div key={o.key}>
                      <ListingCard listing={toCardListing(r, en)} priority={i < 4} />
                      {lines.line2 && <p className="mt-2 text-sm text-[var(--fg-2)]">{loc(lines.line2)}</p>}
                      {endText && <p className="mt-1 text-[13px] font-semibold text-[var(--fg-1)]">{endText}</p>}
                    </div>
                  );
                }
                const first = o.rows[0];
                return (
                  <article key={o.key} className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-1)] bg-white sm:col-span-2">
                    {first.photos[0] && (
                      <div className="relative aspect-[16/9] w-full bg-[var(--bg-surface-alt)]">
                        <Image src={first.photos[0]} alt="" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      {endText && <p className="text-[13px] font-bold uppercase tracking-[0.06em] text-[var(--action)]">{endText}</p>}
                      <h3 className="text-lg font-bold leading-snug text-[var(--fg-1)]">
                        {first.ownerLabel ?? fr("Chalets d'un même propriétaire")} · {en ? `${o.rows.length} cabins` : `${o.rows.length} chalets`}
                      </h3>
                      <p className="text-base font-semibold text-[var(--fg-1)]">{loc(lines.line1)}</p>
                      {lines.line2 && <p className="text-sm text-[var(--fg-2)]">{loc(lines.line2)}</p>}
                      <Link href={offerHref(o)} className="mt-auto inline-flex min-h-11 items-center self-start rounded-[var(--radius-sm)] bg-[var(--fg-1)] px-5 py-3 text-sm font-bold text-white hover:opacity-90">
                        {en ? `See the ${o.rows.length} cabins` : `Voir les ${o.rows.length} chalets`}
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
            {offers.length > shownOffers.length && (
              <p className="mt-6 text-sm text-[var(--fg-2)]">
                <Link href={lp(`${searchBase}&sub=promo`)} className="font-semibold underline underline-offset-2">{fr(`Voir les ${withPromo.length} chalets en promo`)}</Link>
              </p>
            )}
          </section>
        )}

        {/* ── 4. Tableau ── */}
        {!active && tableRows.length > 0 && (
          <section className={`${WRAP} mt-16`}>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--fg-3)]">{fr("Données Kabanalouer")}</p>
            <h2 className="mt-2 text-[length:clamp(26px,3.2vw,40px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr(`Où louer un chalet pas cher ${place} ?`)}</h2>
            <p className="mt-4 max-w-[70ch] text-base leading-relaxed text-[var(--fg-2)]">{fr(tablePara)}</p>
            <div className="mt-6 max-w-[760px] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-1)]">
              <table className="w-full text-left text-sm sm:text-base">
                <caption className="sr-only">{fr(`Chalets à petit prix par ${level === "national" ? "région" : "ville"}`)}</caption>
                <thead className="bg-[var(--bg-surface-alt)] text-xs uppercase tracking-[0.06em] text-[var(--fg-3)]">
                  <tr>
                    <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{fr(level === "national" ? "Région" : "Ville")}</th>
                    <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{fr("Chalets à petit prix")}</th>
                    <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{fr("Dès")}</th>
                    <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{fr("Prix médian")}</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row) => (
                    <tr key={row.label} className="border-t border-[var(--border-1)]">
                      <th scope="row" className="px-3 py-3 font-semibold sm:px-4">
                        {row.linked ? <Link href={row.href} className="tap-area text-[var(--fg-1)] underline-offset-2 hover:underline">{row.label}</Link> : row.label}
                      </th>
                      <td className="px-3 py-3 tabular-nums sm:px-4">{row.count}</td>
                      <td className="px-3 py-3 tabular-nums sm:px-4">{fr(`${money(row.from)}/nuit`)}</td>
                      <td className="px-3 py-3 tabular-nums sm:px-4">{row.median !== null ? fr(`${money(Math.round(row.median))}/nuit`) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-[var(--fg-3)]">{fr(`Prix de départ des chalets à petit prix avec prix affiché. Mis à jour le ${updated}.`)}</p>
            {region && (
              <p className="mt-4 text-sm text-[var(--fg-2)]">
                <Link href={dealsPath(undefined, locale)} className="font-semibold underline underline-offset-2">{fr("Voir tous les chalets pas chers au Québec")}</Link>
              </p>
            )}
          </section>
        )}

        {/* ── 5. Guide (page nationale seulement) ── */}
        {!region && (
          <section className={`${WRAP} mt-16`}>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
              <div className="lg:sticky lg:top-24 lg:self-start">
                <h2 className="text-[length:clamp(26px,3.2vw,40px)] font-extrabold leading-tight tracking-[-0.04em] text-[var(--fg-1)]">{fr(content.guide.title)}</h2>
                <p className="mt-3 text-sm text-[var(--fg-3)]">{fr("Guide rédigé par l’équipe Kabanalouer")}</p>
              </div>
              <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
                {content.guide.blocks.map((b) => (
                  <div key={b.h3}>
                    <h3 className="text-lg font-bold leading-snug text-[var(--fg-1)]">{fr(b.h3)}</h3>
                    <p className="mt-2 text-base leading-relaxed text-[var(--fg-2)]">{fr(b.p)}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── 6. FAQ ── */}
        {faq.length > 0 && (
          <section className={`${WRAP} mt-16`}>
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

        {/* ── 7. Autres thèmes ── */}
        {otherThemes.length > 0 && (
          <section className={`${WRAP} mt-16`}>
            <h2 className="text-lg font-bold text-[var(--fg-1)]">{fr(level === "national" ? "Autres types de chalets" : `Autres types de chalets ${place}`)}</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {otherThemes.map((o) => (
                <li key={o.href}><Link href={o.href} className={`${CHIP} ${CHIP_IDLE}`}>{loc(o.label)}</Link></li>
              ))}
            </ul>
          </section>
        )}

        {/* ── 8. Bannière proprios ── */}
        <div className={`${WRAP} mt-16`}>
          <OwnersSlimBanner title={fr(content.titleOwner)} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
