import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FaqProprios from "@/components/faq/FaqProprios";
import ClaimSearch from "@/components/devenir-hote/ClaimSearch";
import { OwnerAccessProvider } from "@/components/devenir-hote/OwnerAccess";
import { FAQ_PROPRIOS } from "@/content/faqProprios";
import { getDevenirHoteContent } from "@/lib/devenirHoteContent";
import { fr } from "@/lib/frTypography";
import { safeJsonLd } from "@/lib/jsonLd";
import { SITE_URL } from "@/lib/siteUrl";

// Refonte du 2026-11-29 : questions classées en 8 catégories (gratuité d'abord), recherche en direct, sommaire collant, liens profonds.
// Textes FR et EN dans content/faqProprios.ts. Le JSON-LD FAQPage reprend toutes les questions et réponses, identiques au texte affiché.

const OG_IMAGE = `${SITE_URL}/images/og-default.jpg`;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const isEn = locale === "en";
  const { meta } = FAQ_PROPRIOS[isEn ? "en" : "fr"];
  const canonical = isEn ? "/en/owner-faq" : "/faq-hotes";
  const title = isEn ? meta.title : fr(meta.title);
  return {
    // Le titre contient déjà la marque : pas de doublon avec le gabarit « | Kabanalouer »
    title: { absolute: title },
    description: meta.description,
    alternates: {
      canonical,
      languages: { fr: "/faq-hotes", en: "/en/owner-faq", "x-default": "/faq-hotes" },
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

export default async function FaqHotesPage() {
  const locale = await getLocale();
  const isEn = locale === "en";
  const c = FAQ_PROPRIOS[isEn ? "en" : "fr"];
  const hero = getDevenirHoteContent(locale).hero;
  const tx = (s: string) => (isEn ? s : fr(s));

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: isEn ? "en-CA" : "fr-CA",
    mainEntity: c.categories.flatMap((cat) =>
      cat.items.map((it) => ({
        "@type": "Question",
        name: tx(it.q),
        // Mini-bande de chiffres (« 0 $ pour publier · … ») comprise dans la réponse, comme à l'écran
        acceptedAnswer: { "@type": "Answer", text: tx(it.band ? `${it.a} ${it.band.join(" · ")}` : it.a) },
      }))
    ),
  };

  return (
    <OwnerAccessProvider>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }} />
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar />
        <main className="flex-1">
          <FaqProprios />

          {/* ── 1.4 Fin de page ── */}
          <section className="bg-white pb-[clamp(64px,8vw,104px)]">
            <div className="mx-auto w-full max-w-[1280px] px-[clamp(20px,4vw,48px)]">
              <div className="section-dark grid grid-cols-[minmax(0,1fr)] items-center gap-8 rounded-[var(--radius-xl)] bg-[var(--bg-inverse)] p-[clamp(28px,4vw,56px)] min-[900px]:grid-cols-2 min-[900px]:gap-[clamp(32px,5vw,72px)]">
                <div>
                  <h2 className="text-balance text-[length:clamp(28px,3.4vw,44px)] font-extrabold leading-[1.05] tracking-[-0.04em] text-white">{tx(c.end.title)}</h2>
                  <p className="mt-3 text-lg text-[color:var(--fg-muted-on-inverse)]">{tx(c.end.sub)}</p>
                </div>
                <ClaimSearch texts={hero} variant="dark" emplacement="faq_proprios" inputId="faq-claim-search" />
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </OwnerAccessProvider>
  );
}
