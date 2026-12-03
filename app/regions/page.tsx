import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getDealsData } from "@/lib/dealsData";
import { buildRegionsIndex, driveLabel, shareWords, type GroupKey, type RegionEntry } from "@/lib/regionsIndex";
import { regionPath } from "@/lib/placeRouting";
import { joinFr, upperFirst, withArticle } from "@/app/chalets/[...segments]/_components/placeShared";
import { fr, frInt } from "@/lib/frTypography";
import { getThemeLinkVisibility } from "@/lib/themeLinks";
import { localePath } from "@/lib/localePath";
import { safeJsonLd } from "@/lib/jsonLd";
import { seoDescription, seoTitle } from "@/lib/seoText";
import { SITE_URL } from "@/lib/siteUrl";

// Refonte du 2026-11-29 : index des régions calculé sur les fiches (mêmes chiffres que les pages région, lib/regionsIndex.ts).
// Une région sans fiche n'apparaît pas ; de 8 fiches : grande carte avec photo, regroupée par distance ; de 1 à 7 : petite carte texte.

const OG_IMAGE = `${SITE_URL}/images/og-default.jpg`;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const isEn = locale === "en";
  const canonical = isEn ? "/en/regions" : "/regions";
  const { rows, updatedAt } = await getDealsData();
  const idx = buildRegionsIndex(rows, updatedAt);
  const titleBase = isEn ? `Cabin rentals in Quebec by region · ${idx.total} cabins` : fr(`Location de chalet au Québec par région · ${idx.total} chalets`);
  const t = seoTitle(titleBase);
  const description = seoDescription(
    isEn
      ? `${idx.total} cabins for rent in ${idx.nbRegions} regions of Quebec: Laurentians, Québec City region, Lanaudière and more. Write directly to the owner, with no service fees.`
      : fr(`${idx.total} chalets à louer dans ${idx.nbRegions} régions du Québec : Laurentides, région de Québec, Lanaudière et plus. Écrivez directement au propriétaire, sans frais de service.`)
  );
  // Même règle que le lien du pied de page et du menu (lib/themeLinks.ts) : tant que trop peu de régions ont des chalets,
  // la page n'est liée nulle part et reste hors de l'index et du sitemap.
  const { regions: hasEnoughRegions } = await getThemeLinkVisibility();
  return {
    title: t.meta,
    description,
    ...(hasEnoughRegions ? {} : { robots: { index: false, follow: true } }),
    alternates: { canonical, languages: { fr: "/regions", en: "/en/regions", "x-default": "/regions" } },
    openGraph: { title: t.og, description, url: canonical, siteName: "Kabanalouer", locale: isEn ? "en_CA" : "fr_CA", type: "website", images: [{ url: OG_IMAGE, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: t.og, description, images: [OG_IMAGE] },
  };
}

const WRAP = "mx-auto w-full max-w-[1280px] px-[clamp(20px,4vw,48px)]";

const TEXTS = {
  fr: {
    home: "Location de chalet au Québec",
    regions: "Régions",
    h1: "Location de chalet au Québec, région par région",
    tiles: ["chalets au Québec", "régions", "prix de départ le plus bas", "de frais de service"],
    groups: {
      montreal: { title: "Près de Montréal", sub: "" },
      quebec: { title: "Près de Québec", sub: "" },
      loin: { title: "Plus loin, plus grand", sub: "Pour une semaine ou plus" },
    },
    others: "Les autres régions",
    from: "dès",
    cabin: (n: number) => (n === 1 ? "chalet" : "chalets"),
  },
  en: {
    home: "Cabin rentals in Quebec",
    regions: "Regions",
    h1: "Cabin rentals in Quebec, region by region",
    tiles: ["cabins in Quebec", "regions", "lowest starting price", "in service fees"],
    groups: {
      montreal: { title: "Near Montreal", sub: "" },
      quebec: { title: "Near Quebec City", sub: "" },
      loin: { title: "Farther out, bigger", sub: "For a week or more" },
    },
    others: "Other regions",
    from: "from",
    cabin: (n: number) => (n === 1 ? "cabin" : "cabins"),
  },
};

export default async function RegionsPage() {
  const locale = await getLocale();
  const isEn = locale === "en";
  const lang = isEn ? "en" : "fr";
  const T = TEXTS[lang];
  const tx = (s: string) => (isEn ? s : fr(s));
  const money = (n: number) => (isEn ? `$${n.toLocaleString("en-CA")}` : `${frInt(n)} $`);
  const { rows, updatedAt } = await getDealsData();
  const idx = buildRegionsIndex(rows, updatedAt);
  const rName = (e: RegionEntry) => (isEn ? e.region.nameEn : e.region.name);
  const href = (e: RegionEntry) => regionPath(e.region, locale);
  const countLabel = (e: RegionEntry) => `${isEn ? e.count.toLocaleString("en-CA") : frInt(e.count)} ${T.cabin(e.count)}`;

  const top3Names = isEn ? idx.top3.map((e) => e.region.nameEn) : idx.top3.map((e, i) => (i === 0 ? upperFirst(withArticle(e.region.genitive)) : withArticle(e.region.genitive)));
  const share = shareWords(idx.top3Share, lang);
  const intro = isEn ? (
    <>
      Kabanalouer has <strong>{idx.total} cabins</strong> in <strong>{idx.nbRegions} regions</strong>. {top3Names.slice(0, -1).join(", ")} and {top3Names[top3Names.length - 1]} hold {share} of them. Everywhere, you write directly to the owner, with no service fees.
    </>
  ) : (
    <>
      Kabanalouer compte <strong>{idx.total} chalets</strong> dans <strong>{idx.nbRegions} régions</strong>. {fr(joinFr(top3Names))} en regroupent {share}. Partout, vous écrivez directement au propriétaire, sans frais de service.
    </>
  );

  const crumbs = [
    { name: T.home, href: localePath("/", locale) },
    { name: T.regions, href: localePath("/regions", locale) },
  ];
  const shown = [...idx.groups.flatMap((g) => g.entries), ...idx.others];
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${SITE_URL}${c.href}` })),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: tx(T.h1),
      numberOfItems: shown.length,
      itemListElement: shown.map((e, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: rName(e),
        url: `${SITE_URL}${href(e)}`,
        item: { "@type": "ItemList", name: rName(e), url: `${SITE_URL}${href(e)}`, numberOfItems: e.count },
      })),
    },
  ];

  const subtitle = (key: GroupKey, min: number | null, max: number | null) => driveLabel(min, max, lang) ?? T.groups[key].sub;
  let imageIndex = 0;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <Navbar />
      <main className="flex-1">
        <div className={`${WRAP} flex flex-col gap-[clamp(48px,6vw,80px)] pb-[clamp(64px,8vw,104px)] pt-[clamp(48px,7vw,80px)]`}>
          {/* ── 1. En-tête ── */}
          <header className="grid items-end gap-8 min-[900px]:grid-cols-2 min-[900px]:gap-[clamp(32px,5vw,64px)]">
            <div>
              <nav aria-label={isEn ? "Breadcrumb" : "Fil d’Ariane"}>
                <ol className="flex items-center gap-2 text-sm text-[var(--fg-3)]">
                  <li><Link href={crumbs[0].href} className="hover:text-[var(--fg-1)] hover:underline">{T.home}</Link></li>
                  <li aria-hidden="true">›</li>
                  <li aria-current="page" className="font-semibold text-[var(--fg-2)]">{T.regions}</li>
                </ol>
              </nav>
              <h1 className="mt-5 max-w-[18ch] text-balance text-[length:clamp(36px,5.4vw,68px)] font-extrabold leading-[.98] tracking-[var(--tracking-display)] text-charcoal-800">{tx(T.h1)}</h1>
              <p className="mt-5 max-w-[56ch] text-pretty text-[length:clamp(16px,1.5vw,18px)] leading-[1.6] text-[var(--fg-2)]">{intro}</p>
            </div>
            <ul className="grid grid-cols-2 gap-3">
              {[
                { v: isEn ? idx.total.toLocaleString("en-CA") : frInt(idx.total), l: T.tiles[0] },
                { v: String(idx.nbRegions), l: T.tiles[1] },
                { v: idx.prixMin !== null ? money(idx.prixMin) : "—", l: T.tiles[2] },
                { v: money(0), l: T.tiles[3] },
              ].map((tile) => (
                <li key={tile.l} className="rounded-[var(--radius-lg)] bg-[var(--bg-surface-alt)] p-4 sm:p-5">
                  <span className="block whitespace-nowrap text-[28px] font-extrabold leading-none tracking-h2 text-charcoal-800">{tile.v}</span>
                  <span className="mt-2 block text-sm leading-snug text-[var(--fg-2)]">{tile.l}</span>
                </li>
              ))}
            </ul>
          </header>

          {/* ── 2.1 Grandes cartes, par distance ── */}
          {idx.groups.map((g) => (
            <section key={g.key} aria-labelledby={`grp-${g.key}`}>
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2 id={`grp-${g.key}`} className="text-[length:clamp(24px,3vw,34px)] font-extrabold leading-tight tracking-h2 text-charcoal-800">{tx(T.groups[g.key].title)}</h2>
                <p className="text-[15px] text-[var(--fg-3)]">{tx(subtitle(g.key, g.driveMin, g.driveMax))}</p>
              </div>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-4">
                {g.entries.map((e) => {
                  const eager = imageIndex++ < 4;
                  return (
                    <li key={e.region.slug}>
                      <Link href={href(e)} className="group relative block aspect-[4/3] overflow-hidden rounded-[var(--radius-xl)] bg-[var(--bg-inverse)] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]">
                        <Image
                          src={e.region.heroImage}
                          alt=""
                          fill
                          sizes="(min-width: 1280px) 296px, (min-width: 640px) 33vw, 100vw"
                          loading={eager ? "eager" : "lazy"}
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,.62),transparent_62%)]" aria-hidden="true" />
                        <span className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
                          <span className="block text-[length:clamp(20px,2vw,24px)] font-extrabold leading-tight tracking-h3">{tx(rName(e))}</span>
                          <span className="mt-1 block text-sm font-semibold">
                            {countLabel(e)}
                            {e.prixMin !== null && <> · {T.from} {money(e.prixMin)}</>}
                          </span>
                          {e.topCities.length > 0 && <span className="mt-1 block text-[13px] leading-snug text-white/85">{e.topCities.join(" · ")}</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          {/* ── 2.2 Les autres régions ── */}
          {idx.others.length > 0 && (
            <section aria-labelledby="grp-others">
              <h2 id="grp-others" className="mb-6 text-[length:clamp(24px,3vw,34px)] font-extrabold leading-tight tracking-h2 text-charcoal-800">{tx(T.others)}</h2>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-2">
                {idx.others.map((e) => (
                  <li key={e.region.slug}>
                    <Link href={href(e)} className="group flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-2)] px-4 py-3.5 transition-colors hover:border-[var(--fg-1)] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]">
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-bold text-charcoal-800">{tx(rName(e))}</span>
                        <span className="block text-[13px] text-[var(--fg-3)]">{countLabel(e)}</span>
                      </span>
                      <span className="shrink-0 text-charcoal-400 transition-colors group-hover:text-charcoal-800" aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
