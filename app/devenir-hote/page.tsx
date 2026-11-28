import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import FunnelStepTracker from "@/components/FunnelStepTracker";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FaqDetails from "@/components/FaqDetails";
import { CreateListingLink, OwnerAccessProvider } from "@/components/devenir-hote/OwnerAccess";
import HeroPanel from "@/components/devenir-hote/HeroPanel";
import ClaimSearch from "@/components/devenir-hote/ClaimSearch";
import { SavingsCalculator, StickyCta } from "@/components/devenir-hote/LandingInteractive";
import { getDevenirHoteContent, type Profile } from "@/lib/devenirHoteContent";
import { fr } from "@/lib/frTypography";
import { safeJsonLd } from "@/lib/jsonLd";
import { localePath } from "@/lib/localePath";
import { SITE_URL } from "@/lib/siteUrl";

// Refonte du 2026-11-29 : propriétaires ET gestionnaires de chalets, tout est gratuit (publier, recevoir des demandes, louer).
// Textes FR et EN dans lib/devenirHoteContent.ts ; le français passe par fr() (typographie). Seulement des tokens du design system.
// `?profil=gestionnaire` ouvre la bascule du hero sur « Je gère plusieurs chalets ».

const OG_IMAGE = `${SITE_URL}/images/og-default.jpg`;

export async function generateMetadata(): Promise<Metadata> {
  const isEn = (await getLocale()) === "en";
  const { meta } = getDevenirHoteContent(isEn ? "en" : "fr");
  const canonical = isEn ? "/en/become-a-host" : "/devenir-hote";
  const title = isEn ? meta.title : fr(meta.title);
  return {
    // Le titre contient déjà la marque : pas de doublon avec le gabarit « | Kabanalouer »
    title: { absolute: title },
    description: meta.description,
    alternates: {
      canonical,
      languages: { fr: "/devenir-hote", en: "/en/become-a-host", "x-default": "/devenir-hote" },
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
const H2 = "text-balance font-extrabold leading-[1.05] tracking-[-0.04em] text-charcoal-800";

function Check() {
  return (
    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white" aria-hidden="true">
      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 6 9 17l-5-5" />
      </svg>
    </span>
  );
}

export default async function DevenirHotePage({ searchParams }: { searchParams: Promise<{ profil?: string | string[] }> }) {
  const [locale, sp] = await Promise.all([getLocale(), searchParams]);
  const isEn = locale === "en";
  const c = getDevenirHoteContent(locale);
  const tx = (s: string) => (isEn ? s : fr(s));
  const rawProfil = Array.isArray(sp.profil) ? sp.profil[0] : sp.profil;
  const initialProfile: Profile = rawProfil === "gestionnaire" ? "gestionnaire" : "proprio";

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

  return (
    <OwnerAccessProvider>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }} />
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar />
        <FunnelStepTracker step="h_landing" />

        <main className="flex-1">
          {/* ── 1.1 Hero ── */}
          <section className="bg-white">
            <div className={`${WRAP} grid items-center gap-[clamp(36px,5vw,72px)] pb-[clamp(48px,6vw,80px)] pt-[clamp(32px,5vw,72px)] min-[900px]:grid-cols-2`}>
              <HeroPanel c={c.hero} initial={initialProfile} />

              <div className="relative">
                <div className="relative aspect-[5/4] overflow-hidden rounded-[20px] bg-[var(--bg-surface-alt)]">
                  <Image src="/images/devenir-hote/chalet-authentik.webp" alt={c.hero.photoAlt} fill priority sizes="(min-width: 900px) 50vw, 100vw" className="object-cover" />
                </div>
                <div className="absolute -bottom-4 left-4 max-w-[calc(100%-32px)] rounded-[var(--radius-lg)] bg-white px-4 py-3 shadow-[var(--shadow-lg)] sm:-bottom-5 sm:left-6" aria-hidden="true">
                  <p className="text-xs font-bold text-primary">{tx(c.hero.cardLabel)}</p>
                  <p className="mt-0.5 text-sm font-bold text-charcoal-800">{tx(c.hero.cardWhen)}</p>
                  <p className="mt-0.5 text-[13px] text-[var(--fg-3)]">{tx(c.hero.cardCommission)}</p>
                </div>
              </div>
            </div>
          </section>

          {/* ── 1.2 Bande « 4 zéros » ── */}
          <section className="bg-white pb-[clamp(64px,8vw,104px)] pt-4">
            <div className={WRAP}>
              <ul className="section-dark grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-xl)] bg-white/10 min-[480px]:grid-cols-2 min-[1000px]:grid-cols-4">
                {c.zeros.items.map((z) => (
                  <li key={z.label} className="bg-[var(--bg-inverse)] p-[clamp(24px,3vw,36px)]">
                    <span className="block whitespace-nowrap text-[length:clamp(40px,4.5vw,56px)] font-extrabold leading-none tracking-[var(--tracking-display)] text-action-on-dark">{tx(z.figure)}</span>
                    <span className="mt-3 block text-[15px] font-bold text-white">{tx(z.label)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-[var(--fg-3)]">{tx(c.zeros.note)}</p>
            </div>
          </section>

          {/* ── 1.3 Plus de visibilité, moins de gestion ── */}
          <section className="bg-white pb-[clamp(64px,8vw,104px)]">
            <div className={WRAP}>
              <p className={`${EYEBROW} text-primary`}>{tx(c.features.eyebrow)}</p>
              <h2 className={`${H2} mt-4 max-w-[22ch] text-[length:clamp(30px,3.8vw,48px)]`}>{tx(c.features.h2)}</h2>
              <div className="mt-10 grid grid-cols-1 gap-4 min-[960px]:grid-cols-2">
                <div className="section-dark flex flex-col gap-4 rounded-[var(--radius-xl)] bg-[var(--bg-inverse)] p-[clamp(24px,3vw,36px)]">
                  <span className="self-start rounded-[var(--radius-pill)] bg-action px-2.5 py-1 text-xs font-bold uppercase tracking-[0.08em] text-white">{tx(c.features.badge)}</span>
                  <h3 className="text-balance text-[length:clamp(24px,2.6vw,32px)] font-extrabold leading-[1.1] tracking-h2 text-white">{tx(c.features.aiTitle)}</h3>
                  <p className="text-pretty text-base leading-[1.6] text-[color:var(--fg-muted-on-inverse)]">{tx(c.features.aiText)}</p>
                  <div className="mt-auto flex flex-col gap-3 pt-4" aria-hidden="true">
                    <p className="ml-auto max-w-[88%] rounded-[var(--radius-xl)] rounded-br-[4px] bg-white/10 px-4 py-3 text-sm leading-[1.5] text-white">{tx(c.features.chatQuestion)}</p>
                    <div className="rounded-[var(--radius-xl)] bg-white p-4">
                      <p className="text-sm leading-[1.5] text-charcoal-600">{tx(c.features.chatAnswer)}</p>
                      <div className="mt-3 flex items-center gap-3 rounded-[var(--radius-lg)] border border-charcoal-100 p-2.5">
                        <Image src="/images/devenir-hote/chalet-aerien.jpg" alt="" width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0 rounded-[var(--radius-sm)] bg-[var(--bg-surface-alt)] object-cover" />
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="font-bold text-charcoal-800">{tx(c.features.chatCardTitle)}</span>
                          <span className="text-[13px] text-charcoal-400">{tx(c.features.chatCardMeta)}</span>
                          <span className="text-xs font-bold text-primary">kabanalouer.ca</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  {c.features.items.map((f) => (
                    <div key={f.title} className="flex-1 rounded-[var(--radius-xl)] bg-[var(--bg-surface-alt)] p-[clamp(22px,2.6vw,32px)]">
                      <h3 className="text-[19px] font-extrabold leading-snug tracking-h3 text-charcoal-800">{tx(f.title)}</h3>
                      <p className="mt-2 max-w-[52ch] text-pretty text-[15px] leading-[1.6] text-[var(--fg-2)]">{tx(f.text)}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ── 1.4 Gestionnaires de chalets ── */}
          <section id="gestionnaires" className={`scroll-mt-24 bg-[var(--bg-surface-alt)] ${SECTION_Y} focus:outline-none`}>
            <div className={`${WRAP} grid grid-cols-[minmax(0,1fr)] gap-12 min-[900px]:grid-cols-2 min-[900px]:gap-[clamp(40px,6vw,96px)]`}>
              <div>
                <p className={`${EYEBROW} text-primary`}>{tx(c.managers.eyebrow)}</p>
                <h2 className={`${H2} mt-4 max-w-[18ch] text-[length:var(--fs-display)]`}>{tx(c.managers.h2)}</h2>
                <p className="mt-5 max-w-[52ch] text-pretty text-base leading-[1.65] text-[var(--fg-2)]">{tx(c.managers.text)}</p>
                <div className="mt-8 flex flex-wrap gap-3 max-[480px]:flex-col">
                  <CreateListingLink
                    emplacement="gestionnaires"
                    className="inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-[var(--bg-inverse)] px-6 py-[15px] text-[15px] font-bold leading-none text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]"
                  >
                    {tx(c.managers.btnAdd)}
                  </CreateListingLink>
                  <Link
                    href={localePath("/contact?sujet=proprio", locale)}
                    className="inline-flex items-center justify-center rounded-[var(--radius-sm)] border-[1.5px] border-[var(--fg-1)] px-6 py-[13.5px] text-[15px] font-bold leading-none text-charcoal-800 transition-colors hover:bg-white focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]"
                  >
                    {tx(c.managers.btnTalk)}
                  </Link>
                </div>
              </div>
              <ul>
                {c.managers.items.map((it) => (
                  <li key={it.title} className="flex items-start gap-4 border-t border-[var(--border-2)] py-6 first:border-t-0 first:pt-0">
                    <Check />
                    <div>
                      <h3 className="text-[17px] font-bold leading-snug text-charcoal-800">{tx(it.title)}</h3>
                      <p className="mt-1.5 text-pretty text-[15px] leading-[1.6] text-[var(--fg-2)]">{tx(it.text)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* ── 1.5 Calculateur ── */}
          <section className={`bg-white ${SECTION_Y}`}>
            <div className={`${WRAP} grid grid-cols-[minmax(0,1fr)] items-center gap-10 min-[900px]:grid-cols-2 min-[900px]:gap-[clamp(40px,6vw,96px)]`}>
              <div>
                <p className={`${EYEBROW} text-primary`}>{tx(c.calculator.eyebrow)}</p>
                <h2 className={`${H2} mt-4 max-w-[16ch] text-[length:var(--fs-display)]`}>{tx(c.calculator.h2)}</h2>
                <p className="mt-5 max-w-[48ch] text-pretty text-base leading-[1.65] text-[var(--fg-2)]">{tx(c.calculator.text)}</p>
              </div>
              <SavingsCalculator c={c.calculator} locale={locale} />
            </div>
          </section>

          {/* ── 1.6 FAQ ── */}
          <section id="faq" className="w-full scroll-mt-24 bg-white">
            <div className={WRAP}>
              <div className="grid gap-8 border-t border-[var(--border-1)] py-[clamp(64px,8vw,104px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-[clamp(32px,6vw,80px)]">
                <div className="lg:sticky lg:top-[100px] lg:self-start">
                  <h2 className={`${H2} max-w-[420px] text-[length:var(--fs-display)]`}>{tx(c.faq.h2)}</h2>
                  <p className="mt-5 text-base leading-relaxed text-[var(--fg-2)]">
                    {tx(c.faq.ask)}{" "}
                    <Link href={localePath("/contact?sujet=proprio", locale)} className="font-semibold text-link underline-offset-4 hover:underline">
                      {tx(c.faq.askLink)}
                    </Link>
                    .
                  </p>
                </div>
                <FaqDetails items={c.faq.items.map((f, i) => ({ id: `faq-${i}`, question: tx(f.q), answer: tx(f.a) }))} />
              </div>
            </div>
          </section>

          {/* ── 1.7 Bannière « Réclamez-le » ── */}
          <section className="bg-white pb-[clamp(64px,8vw,104px)]">
            <div className={WRAP}>
              <div className="section-dark grid grid-cols-[minmax(0,1fr)] items-center gap-10 rounded-[20px] bg-[var(--bg-inverse)] p-[clamp(28px,5vw,64px)] min-[900px]:grid-cols-2 min-[900px]:gap-[clamp(32px,5vw,72px)]">
                <div>
                  <p className={`${EYEBROW} text-[color:var(--fg-eyebrow-on-inverse)]`}>{tx(c.banner.eyebrow)}</p>
                  <h2 className="mt-4 text-balance text-[length:clamp(30px,4vw,52px)] font-extrabold leading-[1.02] tracking-[-0.04em] text-white">
                    {tx(c.banner.title)} <span className="text-action-on-dark">{tx(c.banner.accent)}</span>
                  </h2>
                  <p className="mt-5 max-w-[46ch] text-pretty text-lg leading-[1.55] text-[color:var(--fg-muted-on-inverse)]">{tx(c.banner.text)}</p>
                </div>
                <ClaimSearch texts={c.hero} variant="dark" emplacement="banniere_bas" inputId="devenir-hote-search-bas" />
              </div>
            </div>
          </section>
        </main>

        <Footer />
        {/* Espace pour que la barre fixe mobile ne cache pas le bas du pied de page */}
        <div className="h-[76px] min-[760px]:hidden" aria-hidden="true" />
        <StickyCta c={c.sticky} />
      </div>
    </OwnerAccessProvider>
  );
}
