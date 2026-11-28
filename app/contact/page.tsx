import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ContactBody from "./ContactBody";
import { getLocale } from "next-intl/server";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/siteUrl";
import { ORGANIZATION_ID } from "@/lib/siteSchema";
import { CONTACT, parseContactSubject } from "@/content/contact";
import { fr } from "@/lib/frTypography";
import { safeJsonLd } from "@/lib/jsonLd";

// Refonte du 2026-11-29 : page plus humaine, qui oriente chaque visiteur vers la bonne réponse avant qu'il écrive
// (bloc « Avant d'écrire » selon le sujet) et un formulaire plus court. Textes FR et EN dans content/contact.ts.
// `?sujet=voyageur|proprio|idee|media` présélectionne le sujet (liens de la FAQ proprios, etc.).

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const isEn = locale === "en";
  const { meta } = CONTACT[isEn ? "en" : "fr"];
  const canonical = isEn ? "/en/contact" : "/contact";
  return {
    // Le titre est déjà complet (avec la marque) : on évite le doublon du gabarit « | Kabanalouer »
    title: { absolute: meta.title },
    description: meta.description,
    alternates: {
      canonical,
      languages: { fr: "/contact", en: "/en/contact", "x-default": "/contact" },
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: canonical,
      siteName: "Kabanalouer",
      locale: isEn ? "en_CA" : "fr_CA",
      type: "website",
      images: [{ url: `${SITE_URL}/images/og-default.jpg`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title: meta.title, description: meta.description, images: [`${SITE_URL}/images/og-default.jpg`] },
  };
}

// L'Organization (nom, logo, fondateur) est déclarée dans app/layout.tsx ; on la complète ici par son @id avec le point de contact.
function contactJsonLd(isEn: boolean) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        url: `${SITE_URL}${isEn ? "/en/contact" : "/contact"}`,
        name: isEn ? "Contact us" : "Nous contacter",
        inLanguage: isEn ? "en-CA" : "fr-CA",
        about: { "@id": ORGANIZATION_ID },
      },
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: "Kabanalouer",
        url: SITE_URL,
        contactPoint: {
          "@type": "ContactPoint",
          email: "info@kabanalouer.ca",
          contactType: "customer support",
          availableLanguage: ["fr", "en"],
          hoursAvailable: {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            opens: "09:00",
            closes: "17:00",
          },
        },
      },
    ],
  };
}

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ sujet?: string | string[] }> }) {
  const [locale, sp] = await Promise.all([getLocale(), searchParams]);
  const isEn = locale === "en";
  const c = CONTACT[isEn ? "en" : "fr"];
  const tx = (s: string) => (isEn ? s : fr(s));

  return (
    <div className="flex min-h-screen flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(contactJsonLd(isEn)) }} />
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-[clamp(40px,5vw,64px)] px-[clamp(20px,4vw,48px)] pb-[clamp(64px,8vw,104px)] pt-[clamp(48px,7vw,88px)]">
          {/* ── 1.1 En-tête ── */}
          <header className="grid items-end gap-8 min-[900px]:grid-cols-[minmax(0,1fr)_auto] min-[900px]:gap-[clamp(32px,5vw,64px)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">{tx(c.header.eyebrow)}</p>
              <h1 className="mt-4 max-w-[16ch] text-balance text-[length:clamp(40px,6vw,76px)] font-extrabold leading-[.98] tracking-[var(--tracking-display)] text-charcoal-800">
                {tx(c.header.h1)}
              </h1>
              <p className="mt-5 max-w-[48ch] text-pretty text-[length:clamp(17px,1.6vw,19px)] leading-[1.55] text-[var(--fg-2)]">{tx(c.header.sub)}</p>
            </div>
            <figure className="flex max-w-[460px] items-center gap-4 rounded-[var(--radius-xl)] bg-[var(--bg-surface-alt)] px-5 py-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full">
                <Image src="/images/a-propos/simon-lemay-portrait.webp" alt="Simon Lemay" fill sizes="64px" className="object-cover object-[50%_20%]" />
              </div>
              <figcaption>
                <p className="text-base font-bold text-charcoal-800">{tx(c.header.founder)}</p>
                <blockquote className="mt-1 text-sm leading-[1.5] text-[var(--fg-2)]">«&nbsp;{tx(c.header.quote)}&nbsp;»</blockquote>
              </figcaption>
            </figure>
          </header>

          {/* ── 1.2 Corps : aide + coordonnées, formulaire ── */}
          <ContactBody initialSubject={parseContactSubject(sp.sujet)} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
