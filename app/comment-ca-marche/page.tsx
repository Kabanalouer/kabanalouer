import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PriceComparison from "@/components/PriceComparison";
import FaqDetails from "@/components/FaqDetails";
import AnchorLink from "@/components/home/AnchorLink";
import { getLocale } from "next-intl/server";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/siteUrl";
import { localePath } from "@/lib/localePath";
import { fr } from "@/lib/frTypography";
import { safeJsonLd } from "@/lib/jsonLd";
import { COMMENT_CA_MARCHE } from "@/content/commentCaMarche";

// Refonte du 2026-11-29, destinée aux voyageurs : le parcours en 3 étapes (avec illustrations construites en HTML et CSS),
// l'entente et le paiement directement avec le proprio, le comparatif de prix comme preuve, les bons réflexes et la FAQ.
// Textes FR et EN dans content/commentCaMarche.ts ; le français passe par fr() (typographie). Seulement des tokens du design system.

const OG_IMAGE = `${SITE_URL}/images/og-default.jpg`;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const isEn = locale === "en";
  const { meta } = COMMENT_CA_MARCHE[isEn ? "en" : "fr"];
  const canonical = isEn ? "/en/how-it-works" : "/comment-ca-marche";
  const title = isEn ? meta.title : fr(meta.title);
  return {
    // Le titre contient déjà la marque : pas de doublon avec le gabarit « | Kabanalouer »
    title: { absolute: title },
    description: meta.description,
    alternates: {
      canonical,
      languages: { fr: "/comment-ca-marche", en: "/en/how-it-works", "x-default": "/comment-ca-marche" },
    },
    openGraph: {
      title,
      description: meta.description,
      url: canonical,
      siteName: "Kabanalouer",
      locale: isEn ? "en_CA" : "fr_CA",
      type: "website",
      images: [{ url: OG_IMAGE, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description: meta.description, images: [OG_IMAGE] },
  };
}

const WRAP = "mx-auto w-full max-w-[1280px] px-[clamp(20px,4vw,48px)]";
const SECTION_Y = "py-[clamp(64px,8vw,104px)]";
const EYEBROW = "text-xs font-semibold uppercase tracking-[0.08em]";
const BTN = "inline-flex items-center justify-center rounded-[var(--radius-sm)] px-7 py-[15px] text-[15px] font-bold leading-none transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]";

export default async function CommentCaMarchePage() {
  const locale = await getLocale();
  const isEn = locale === "en";
  const c = COMMENT_CA_MARCHE[isEn ? "en" : "fr"];
  const tx = (s: string) => (isEn ? s : fr(s));
  const pageUrl = `${SITE_URL}${isEn ? "/en/how-it-works" : "/comment-ca-marche"}`;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: isEn ? "en-CA" : "fr-CA",
    mainEntity: c.faq.items.map((f) => ({
      "@type": "Question",
      name: tx(f.q),
      acceptedAnswer: { "@type": "Answer", text: tx(f.a) },
    })),
  };
  const howToJsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: tx(c.meta.howToName),
    inLanguage: isEn ? "en-CA" : "fr-CA",
    step: c.steps.map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: tx(s.title),
      text: tx(s.detail),
      url: `${pageUrl}#etape-${i + 1}`,
    })),
  };

  // Illustrations : mêmes composants visuels que le site (barre de recherche, pastilles, bulles, cartes), non interactifs
  const searchIllustration = (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="flex items-center justify-between gap-3 rounded-[var(--radius-pill)] border border-[var(--border-2)] bg-white py-2 pl-5 pr-2 shadow-sm">
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-bold text-charcoal-800">{c.illus.searchPlace}</p>
          <p className="truncate text-xs text-[var(--fg-3)]">{c.illus.searchWhen}</p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-action text-white">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {c.illus.chips.map((chip, i) => (
          <span
            key={chip}
            className={`rounded-[var(--radius-pill)] border px-3.5 py-2 text-[13px] font-semibold ${i === 0 ? "border-[var(--fg-1)] bg-[var(--fg-1)] text-white" : "border-[var(--border-2)] bg-white text-charcoal-800"}`}
          >
            {tx(chip)}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {["/images/themes/spa.webp", "/images/themes/waterfront.webp"].map((src) => (
          <div key={src} className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] bg-white">
            <Image src={src} alt="" fill sizes="(min-width: 900px) 220px, 40vw" className="object-cover" loading="lazy" />
          </div>
        ))}
      </div>
    </div>
  );

  const messageIllustration = (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <p className="ml-auto max-w-[86%] rounded-[var(--radius-xl)] rounded-br-[4px] bg-[var(--fg-1)] px-4 py-3 text-[15px] leading-[1.45] text-white">{tx(c.illus.messageTraveler)}</p>
      <div className="max-w-[86%]">
        <p className="rounded-[var(--radius-xl)] rounded-bl-[4px] border border-[var(--border-2)] bg-white px-4 py-3 text-[15px] leading-[1.45] text-charcoal-800">{tx(c.illus.messageOwner)}</p>
        <p className="mt-2 pl-1 text-xs text-[var(--fg-3)]">{tx(c.illus.messageCaption)}</p>
      </div>
    </div>
  );

  const recapIllustration = (
    <div className="rounded-[var(--radius-xl)] border border-[var(--border-1)] bg-white p-5 sm:p-6" aria-hidden="true">
      <dl className="flex flex-col gap-3 text-[15px]">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-[var(--fg-2)]">{tx(c.illus.recapStay)}</dt>
          <dd className="whitespace-nowrap font-bold text-charcoal-800">{tx(c.illus.recapStayValue)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-[var(--fg-2)]">{tx(c.illus.recapTaxes)}</dt>
          <dd className="text-right text-[var(--fg-2)]">{tx(c.illus.recapTaxesValue)}</dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[var(--border-2)] pt-3">
          <dt className="font-bold text-charcoal-800">{tx(c.illus.recapFee)}</dt>
          <dd className="whitespace-nowrap text-xl font-extrabold text-action">{tx(c.illus.recapFeeValue)}</dd>
        </div>
      </dl>
      <p className="mt-4 text-xs text-[var(--fg-3)]">{tx(c.illus.recapNote)}</p>
    </div>
  );
  const illustrations = [searchIllustration, messageIllustration, recapIllustration];

  return (
    <div className="flex min-h-screen flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(howToJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }} />
      <Navbar />
      <main className="flex flex-1 flex-col">
        {/* ── 1.1 En-tête + bande des 3 étapes ── */}
        <section className="bg-white">
          <div className={`${WRAP} pb-[clamp(48px,6vw,80px)] pt-[clamp(48px,7vw,88px)]`}>
            <p className={`${EYEBROW} text-primary`}>{tx(c.header.eyebrow)}</p>
            <h1 className="mt-4 max-w-[860px] text-balance text-[length:clamp(40px,6vw,76px)] font-extrabold leading-[.98] tracking-[var(--tracking-display)] text-charcoal-800">
              {tx(c.header.h1)}
            </h1>
            <p className="mt-5 max-w-[54ch] text-pretty text-[length:clamp(17px,1.6vw,19px)] leading-[1.55] text-[var(--fg-2)]">{tx(c.header.sub)}</p>

            <ol className="mt-[clamp(32px,4vw,48px)] grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-xl)] bg-[var(--border-2)] min-[700px]:grid-cols-3">
              {c.steps.map((s, i) => (
                <li key={s.title} className="bg-[var(--bg-surface-alt)]">
                  <AnchorLink
                    href={`#etape-${i + 1}`}
                    className="block h-full p-[clamp(22px,2.6vw,32px)] transition-colors hover:bg-[var(--border-1)] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]"
                  >
                    <span className="block text-[length:clamp(40px,4.5vw,56px)] font-extrabold leading-none tracking-[var(--tracking-display)] text-action">{i + 1}</span>
                    <span className="mt-4 block text-[19px] font-extrabold leading-snug text-charcoal-800">{tx(s.title)}</span>
                    <span className="mt-2 block text-sm leading-[1.5] text-[var(--fg-2)]">{tx(s.summary)}</span>
                  </AnchorLink>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── 1.2 Les 3 étapes en détail ── */}
        <section className="bg-white pb-[clamp(64px,8vw,104px)]">
          <div className={`${WRAP} flex flex-col gap-[clamp(48px,7vw,96px)]`}>
            {c.steps.map((s, i) => (
              <div key={s.title} id={`etape-${i + 1}`} className="scroll-mt-24 grid grid-cols-[minmax(0,1fr)] items-center gap-8 focus:outline-none min-[900px]:grid-cols-2 min-[900px]:gap-[clamp(40px,6vw,96px)]">
                <div>
                  <p className="text-[13px] font-bold text-action">{tx(c.stepWord)} {i + 1}</p>
                  <h2 className="mt-3 text-balance text-[length:clamp(28px,3.4vw,42px)] font-extrabold leading-[1.05] tracking-[-0.04em] text-charcoal-800">{tx(s.title)}</h2>
                  <p className="mt-4 max-w-[48ch] text-pretty text-[17px] leading-[1.6] text-[var(--fg-2)]">{tx(s.detail)}</p>
                  {s.link && (
                    <Link href={localePath(s.link.href, locale)} className="mt-5 inline-block text-base font-bold text-link underline-offset-4 hover:underline focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]">
                      {tx(s.link.label)}
                    </Link>
                  )}
                </div>
                <div className="rounded-[var(--radius-xl)] bg-[var(--bg-surface-alt)] p-[clamp(20px,3vw,32px)]">{illustrations[i]}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── 1.3 Comparatif (le même que l'accueil) ── */}
        <PriceComparison override={{ id: "comparatif", eyebrow: tx(c.compare.eyebrow), title: tx(c.compare.title), accent: tx(c.compare.accent) }} />

        {/* ── 1.4 Réserver en confiance ── */}
        <section className={`bg-white ${SECTION_Y}`}>
          <div className={WRAP}>
            <p className={`${EYEBROW} text-primary`}>{tx(c.trust.eyebrow)}</p>
            <h2 className="mt-4 max-w-[20ch] text-balance text-[length:var(--fs-display)] font-extrabold leading-[1.02] tracking-[-0.04em] text-charcoal-800">{tx(c.trust.title)}</h2>
            <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-x-8 gap-y-10">
              {c.trust.items.map((it) => {
                const [before, after] = it.linkLabel ? tx(it.text).split("{link}") : [tx(it.text), ""];
                return (
                  <div key={it.title} className="border-t border-[var(--border-2)] pt-5">
                    <h3 className="text-[18px] font-bold leading-snug text-charcoal-800">{tx(it.title)}</h3>
                    <p className="mt-2 text-pretty text-[15px] leading-[1.6] text-[var(--fg-2)]">
                      {before}
                      {it.linkLabel && it.linkHref && (
                        <Link href={localePath(it.linkHref, locale)} className="font-semibold text-link underline-offset-4 hover:underline">
                          {tx(it.linkLabel)}
                        </Link>
                      )}
                      {after}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── 1.5 FAQ ── */}
        <section className="w-full bg-white">
          <div className={WRAP}>
            <div className="grid gap-8 border-t border-[var(--border-1)] py-[clamp(64px,8vw,104px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-[clamp(32px,6vw,80px)]">
              <div className="lg:sticky lg:top-[100px] lg:self-start">
                <h2 className="max-w-[420px] text-balance text-[length:var(--fs-display)] font-extrabold leading-[1.02] tracking-[-0.04em] text-charcoal-800">{tx(c.faq.title)}</h2>
                <p className="mt-5 text-base leading-relaxed text-[var(--fg-2)]">
                  {tx(c.faq.ask)}{" "}
                  <Link href={localePath("/contact?sujet=voyageur", locale)} className="font-semibold text-link underline-offset-4 hover:underline">
                    {tx(c.faq.askLink)}
                  </Link>
                  .
                </p>
              </div>
              <FaqDetails items={c.faq.items.map((f, i) => ({ id: `faq-${i}`, question: tx(f.q), answer: tx(f.a) }))} />
            </div>
          </div>
        </section>

        {/* ── 1.6 Appel à l'action final ── */}
        <section className="bg-white pb-[clamp(64px,8vw,104px)]">
          <div className={WRAP}>
            <div className="section-dark flex flex-wrap items-center justify-between gap-6 rounded-[var(--radius-xl)] bg-[var(--bg-inverse)] p-[clamp(28px,4vw,56px)]">
              <div>
                <h2 className="text-balance text-[length:clamp(26px,3vw,38px)] font-extrabold leading-[1.1] tracking-h2 text-white">{tx(c.cta.title)}</h2>
                <p className="mt-2 text-base text-[color:var(--fg-muted-on-inverse)]">{tx(c.cta.sub)}</p>
              </div>
              <Link href={localePath("/chalets", locale)} className={`${BTN} bg-action text-white hover:bg-action-hover active:bg-action-press max-[480px]:w-full`}>
                {tx(c.cta.button)}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
