import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PriceComparison from "@/components/PriceComparison";
import FaqDetails from "@/components/FaqDetails";
import AnchorLink from "@/components/home/AnchorLink";
import { StandaloneCreateListingLink } from "@/components/devenir-hote/OwnerAccess";
import { getTranslations, getLocale } from "next-intl/server";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/siteUrl";
import { ORGANIZATION_ID, WEBSITE_ID } from "@/lib/siteSchema";
import { A_PROPOS } from "@/content/aPropos";
import { fr } from "@/lib/frTypography";
import { localePath } from "@/lib/localePath";
import { safeJsonLd } from "@/lib/jsonLd";

// Refonte du 2026-11-29 : tout est gratuit (publier, recevoir des demandes, louer), modèle d'affaires expliqué, comparatif de prix
// pour les voyageurs. Textes FR et EN dans content/aPropos.ts ; le français passe par fr() (typographie), l'anglais est tel quel.
// Seulement des tokens du design system (tokens-v4.css) : aucune couleur codée en dur.

const OG_IMAGE = `${SITE_URL}/images/og-default.jpg`;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const isEn = locale === "en";
  const { meta } = A_PROPOS[isEn ? "en" : "fr"];
  const canonical = isEn ? "/en/about" : "/a-propos";
  const title = isEn ? meta.title : fr(meta.title);
  return {
    // `absolute` : le titre est déjà complet, le gabarit « | Kabanalouer » ne s'y ajoute pas
    title: { absolute: title },
    description: meta.description,
    alternates: {
      canonical,
      languages: { fr: "/a-propos", en: "/en/about", "x-default": "/a-propos" },
    },
    openGraph: {
      title,
      description: meta.description,
      url: canonical,
      siteName: "Kabanalouer",
      locale: isEn ? "en_CA" : "fr_CA",
      type: "website",
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: meta.ogAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: meta.description,
      images: [OG_IMAGE],
    },
  };
}

// Date de la dernière révision du texte de la page (à changer quand le texte change)
const ABOUT_UPDATED_ON = "2026-11-29";

// L'Organization elle-même (nom, adresse, logo, fondateur Simon Lemay, zone desservie) est déclarée une seule fois dans
// app/layout.tsx : la page À propos s'y rattache par son @id.
function aboutPageJsonLd(isEn: boolean) {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: `${SITE_URL}${isEn ? "/en/about" : "/a-propos"}`,
    name: isEn ? "About Kabanalouer" : "À propos de Kabanalouer",
    inLanguage: isEn ? "en-CA" : "fr-CA",
    about: { "@id": ORGANIZATION_ID },
    dateModified: ABOUT_UPDATED_ON,
    isPartOf: { "@id": WEBSITE_ID },
  };
}

const WRAP = "mx-auto w-full max-w-[1280px] px-[clamp(20px,4vw,48px)]";
const SECTION_Y = "py-[clamp(64px,8vw,104px)]";
const EYEBROW = "text-xs font-semibold uppercase tracking-[0.08em]";
const BTN = "inline-flex items-center justify-center rounded-[var(--radius-sm)] px-6 py-[15px] text-[15px] font-bold leading-none transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]";

function Heart() {
  return (
    <svg className="h-3.5 w-3.5 text-action" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

export default async function AProposPage() {
  const [t, locale] = await Promise.all([getTranslations("aPropos"), getLocale()]);
  const isEn = locale === "en";
  const c = A_PROPOS[isEn ? "en" : "fr"];
  const tx = (s: string) => (isEn ? s : fr(s));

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

  const updated = new Date(`${ABOUT_UPDATED_ON}T12:00:00`).toLocaleDateString(isEn ? "en-CA" : "fr-CA", { day: "numeric", month: "long", year: "numeric" });

  const ownerCta = (emplacement: string, className: string, children: React.ReactNode) => (
    <StandaloneCreateListingLink emplacement={emplacement} className={className}>
      {children}
    </StandaloneCreateListingLink>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(aboutPageJsonLd(isEn)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }} />
      <Navbar />
      <main className="flex flex-1 flex-col">
        {/* ── 1.1 Hero ── */}
        <section className="bg-white">
          <div className={`${WRAP} flex flex-col items-center py-[clamp(56px,8vw,112px)] text-center`}>
            <p className="mb-6 inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--bg-surface-alt)] px-4 py-1.5 text-[13px] font-semibold text-charcoal-800">
              {tx(c.hero.badgeBefore)} <Heart /> {tx(c.hero.badgeAfter)}
            </p>
            <h1 className="max-w-[16ch] text-balance text-[length:clamp(40px,6.4vw,84px)] font-extrabold leading-[.98] tracking-[var(--tracking-display)] text-charcoal-800">
              {tx(c.hero.h1)}
            </h1>
            <p className="mt-6 max-w-[56ch] text-pretty text-[length:clamp(17px,1.6vw,20px)] leading-[1.55] text-[var(--fg-2)]">{tx(c.hero.sub)}</p>
            <div className="mt-9 flex w-full flex-wrap justify-center gap-3 max-[480px]:flex-col">
              <AnchorLink href="#voyageurs" className={`${BTN} bg-[var(--fg-1)] text-white hover:opacity-90 max-[480px]:w-full`}>
                {tx(c.hero.btnTravelers)}
              </AnchorLink>
              <AnchorLink href="#proprios" className={`${BTN} bg-action text-white hover:bg-action-hover active:bg-action-press max-[480px]:w-full`}>
                {tx(c.hero.btnOwners)}
              </AnchorLink>
            </div>
          </div>
        </section>

        {/* ── 1.2 « 100 % gratuit. Vraiment. » ── */}
        <section className={`section-dark ${SECTION_Y}`}>
          <div className={WRAP}>
            <p className={`${EYEBROW} text-[color:var(--fg-eyebrow-on-inverse)]`}>{tx(c.free.eyebrow)}</p>
            <h2 className="mt-4 text-[length:clamp(36px,5vw,64px)] font-extrabold leading-[1.02] tracking-[var(--tracking-display)] text-white">
              {tx(c.free.title)} <span className="text-action-on-dark">{tx(c.free.accent)}</span>
            </h2>
            <p className="mt-5 max-w-[58ch] text-pretty text-[length:clamp(17px,1.6vw,20px)] leading-[1.55] text-[color:var(--fg-muted-on-inverse)]">{tx(c.free.text)}</p>

            <ul className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-xl)] bg-white/10 min-[480px]:grid-cols-2 lg:grid-cols-4">
              {c.free.tiles.map((tile) => (
                <li key={tile.title} className="bg-[var(--bg-inverse)] p-[clamp(24px,3vw,36px)]">
                  <span className="block whitespace-nowrap text-[length:clamp(48px,5.5vw,72px)] font-extrabold leading-none tracking-[var(--tracking-display)] text-action-on-dark">{tx(tile.figure)}</span>
                  <h3 className="mt-4 text-[17px] font-bold leading-snug text-white">{tx(tile.title)}</h3>
                  <p className="mt-2 text-sm leading-[1.55] text-[color:var(--fg-muted-on-inverse)]">{tx(tile.desc)}</p>
                </li>
              ))}
            </ul>

            <div className="mt-14 grid gap-6 border-t border-white/10 pt-10 min-[720px]:grid-cols-2 min-[720px]:gap-[clamp(32px,6vw,80px)]">
              <div>
                <p className={`${EYEBROW} text-[color:var(--fg-eyebrow-on-inverse)]`}>{tx(c.free.modelEyebrow)}</p>
                <h3 className="mt-3 text-balance text-[length:clamp(24px,2.6vw,32px)] font-extrabold leading-[1.1] tracking-h3 text-white">{tx(c.free.modelTitle)}</h3>
              </div>
              <div>
                <p className="max-w-[58ch] text-pretty text-base leading-[1.65] text-[color:var(--fg-muted-on-inverse)]">{tx(c.free.modelText)}</p>
                <p className="mt-4 text-sm font-semibold text-white">{tx(c.free.modelSmall)}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── 1.3 Pour les proprios ── */}
        <section id="proprios" className={`scroll-mt-20 bg-white ${SECTION_Y} focus:outline-none`}>
          <div className={`${WRAP} grid grid-cols-[minmax(0,1fr)] gap-12 min-[900px]:grid-cols-2 min-[900px]:gap-[clamp(40px,6vw,96px)]`}>
            <div className="min-[900px]:sticky min-[900px]:top-[100px] min-[900px]:self-start">
              <p className={`${EYEBROW} text-primary`}>{tx(c.owners.eyebrow)}</p>
              <h2 className="mt-4 max-w-[16ch] text-balance text-[length:var(--fs-display)] font-extrabold leading-[1.02] tracking-[-0.04em] text-charcoal-800">{tx(c.owners.title)}</h2>
              <p className="mt-5 max-w-[52ch] text-pretty text-base leading-[1.65] text-[var(--fg-2)]">{tx(c.owners.text)}</p>

              <div className="mt-8 rounded-[var(--radius-xl)] bg-[var(--bg-surface-alt)] p-6">
                <p className="text-sm font-bold text-charcoal-800">{tx(c.owners.example.title)}</p>
                <dl className="mt-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[var(--border-2)] pb-3">
                    <dt className="text-sm text-[var(--fg-2)]">{tx(c.owners.example.platformLabel)}</dt>
                    <dd className="text-sm font-semibold text-[var(--fg-2)]">{tx(c.owners.example.platformValue)}</dd>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <dt className="text-sm font-bold text-charcoal-800">{tx(c.owners.example.usLabel)}</dt>
                    <dd className="text-[28px] font-extrabold leading-none tracking-h3 text-action">{tx(c.owners.example.usValue)}</dd>
                  </div>
                </dl>
                <p className="mt-4 text-xs leading-normal text-[var(--fg-3)]">{tx(c.owners.example.note)}</p>
              </div>

              <div className="mt-8">
                {ownerCta("a_propos_proprios", `${BTN} bg-action text-white hover:bg-action-hover active:bg-action-press max-[480px]:w-full`, tx(c.owners.cta))}
              </div>
            </div>

            <ol>
              {c.owners.steps.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 border-t border-[var(--border-2)] py-7 first:border-t-0 first:pt-0 sm:gap-x-7">
                  <span className="w-[2ch] text-[32px] font-extrabold leading-none tracking-h3 text-primary" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-[length:clamp(19px,1.8vw,22px)] font-bold leading-snug tracking-h3 text-charcoal-800">{tx(s.title)}</h3>
                    <p className="mt-2 max-w-[52ch] text-pretty text-base leading-[1.65] text-[var(--fg-2)]">{tx(s.desc)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── 1.4 Pour les voyageurs : même comparatif que l'accueil ── */}
        <PriceComparison
          override={{
            id: "voyageurs",
            eyebrow: tx(c.travelers.eyebrow),
            title: tx(c.travelers.title),
            accent: tx(c.travelers.accent),
            desc: tx(c.travelers.desc),
            extra: (
              <>
                <ol className="mt-1 flex flex-col gap-3">
                  {c.travelers.steps.map((s, i) => (
                    <li key={s} className="flex items-start gap-3 text-base leading-snug text-white">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/25 text-sm font-bold" aria-hidden="true">{i + 1}</span>
                      <span className="pt-[3px]">{tx(s)}</span>
                    </li>
                  ))}
                </ol>
                <div>
                  <Link href={localePath("/chalets", locale)} className={`${BTN} mt-2 bg-white text-[color:var(--bg-inverse)] hover:opacity-90 max-[480px]:w-full`}>
                    {tx(c.travelers.button)}
                  </Link>
                </div>
              </>
            ),
          }}
        />

        {/* ── 1.5 D'où vient Kabanalouer ── */}
        <section className={`bg-white ${SECTION_Y}`}>
          <div className={`${WRAP} grid items-center gap-10 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] min-[900px]:gap-[clamp(40px,6vw,96px)]`}>
            <div className="relative aspect-[4/5] max-h-[560px] w-full max-w-[448px] overflow-hidden rounded-[var(--radius-xl)] bg-[var(--bg-surface-alt)]">
              <Image
                src="/images/a-propos/simon-lemay-portrait.webp"
                alt={c.origin.photoAlt}
                fill
                sizes="(min-width: 900px) 40vw, (min-width: 480px) 448px, 100vw"
                className="object-cover object-[50%_20%]"
                loading="lazy"
              />
            </div>
            <div>
              <p className={`${EYEBROW} text-primary`}>{tx(c.origin.eyebrow)}</p>
              <h2 className="mt-4 max-w-[20ch] text-balance text-[length:var(--fs-display)] font-extrabold leading-[1.02] tracking-[-0.04em] text-charcoal-800">{tx(c.origin.title)}</h2>
              <div className="mt-6 flex max-w-[60ch] flex-col gap-4 text-pretty text-[length:clamp(16px,1.4vw,18px)] leading-[1.65] text-[var(--fg-2)]">
                <p>{tx(c.origin.p1)}</p>
                <p>{tx(c.origin.p2)}</p>
              </div>
              <p className="mt-8 text-base text-charcoal-800">
                <strong className="font-extrabold">Simon Lemay</strong>, {c.origin.signatureRole}
              </p>
              <p className="mt-2 text-sm text-[var(--fg-3)]">{t("updatedOn", { date: updated })}</p>
            </div>
          </div>
        </section>

        {/* ── 1.6 FAQ « C'est quoi, le piège ? » ── */}
        <section className="w-full bg-white">
          <div className={WRAP}>
            <div className="grid gap-8 border-t border-[var(--border-1)] py-[clamp(64px,8vw,104px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-[clamp(32px,6vw,80px)]">
              <div className="lg:sticky lg:top-[100px] lg:self-start">
                <h2 className="max-w-[420px] text-balance text-[length:var(--fs-display)] font-extrabold leading-[1.02] tracking-[-0.04em] text-charcoal-800">{tx(c.faq.title)}</h2>
                <p className="mt-5 max-w-[34ch] text-base leading-relaxed text-[var(--fg-2)]">{tx(c.faq.intro)}</p>
              </div>
              <FaqDetails items={c.faq.items.map((f, i) => ({ id: `faq-${i}`, question: tx(f.q), answer: tx(f.a) }))} />
            </div>
          </div>
        </section>

        {/* ── 1.7 Double appel à l'action ── */}
        <section className="bg-white pb-[clamp(64px,8vw,104px)]">
          <div className={`${WRAP} grid gap-5 min-[800px]:grid-cols-2`}>
            <Link
              href={localePath("/chalets", locale)}
              className="group flex flex-col justify-between gap-10 rounded-[var(--radius-xl)] bg-[var(--bg-surface-alt)] p-[clamp(28px,4vw,48px)] transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]"
            >
              <span>
                <span className={`${EYEBROW} block text-primary`}>{tx(c.cta.travelers.eyebrow)}</span>
                <span className="mt-4 block max-w-[20ch] text-balance text-[length:clamp(24px,2.6vw,32px)] font-extrabold leading-[1.1] tracking-h3 text-charcoal-800">{tx(c.cta.travelers.title)}</span>
              </span>
              <span className="text-base font-bold text-link group-hover:underline underline-offset-4">{tx(c.cta.travelers.link)}</span>
            </Link>
            {ownerCta(
              "a_propos_double_cta",
              "section-dark group flex flex-col justify-between gap-10 rounded-[var(--radius-xl)] bg-[var(--bg-inverse)] p-[clamp(28px,4vw,48px)] transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]",
              <>
                <span>
                  <span className={`${EYEBROW} block text-[color:var(--fg-eyebrow-on-inverse)]`}>{tx(c.cta.owners.eyebrow)}</span>
                  <span className="mt-4 block max-w-[20ch] text-balance text-[length:clamp(24px,2.6vw,32px)] font-extrabold leading-[1.1] tracking-h3 text-white">{tx(c.cta.owners.title)}</span>
                </span>
                <span className="text-base font-bold text-action-on-dark group-hover:underline underline-offset-4">{tx(c.cta.owners.link)}</span>
              </>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
