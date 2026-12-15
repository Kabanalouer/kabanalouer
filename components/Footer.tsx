import Link from "next/link";
import { getTranslations, getLocale } from "next-intl/server";
import FooterFeedbackLink from "./FooterFeedbackLink";
import ManageCookiesLink from "./ManageCookiesLink";
import FooterLangToggle from "./FooterLangToggle";
import SocialLinks from "./SocialLinks";
import { localePath } from "@/lib/localePath";
import { DOG_FRIENDLY_PATH_EN, DOG_FRIENDLY_PATH_FR } from "@/lib/dogPolicy";
import { ACCESSIBLE_PATH_EN, ACCESSIBLE_PATH_FR } from "@/lib/accessibility";
import { DEALS_PATH_EN, DEALS_PATH_FR } from "@/lib/promoLabel";
import { getThemeLinkVisibility } from "@/lib/themeLinks";
import { getDealsData } from "@/lib/dealsData";
import { REGIONS } from "@/lib/regions";
import { AMENITY_LANDINGS, type AmenityLandingKey } from "@/lib/amenityLandings";

// Clé de traduction (footer.types.*) de chaque page thématique par équipement
const AMENITY_TYPE_MESSAGE_KEY: Record<AmenityLandingKey, string> = {
  spa: "spa",
  sauna: "sauna",
  waterfront: "waterfront",
  "pool-table": "poolTable",
  "ev-charger": "evCharger",
  "remote-work": "remoteWork",
  pool: "pool",
  "group-20": "group20",
};

function FooterLogo() {
  return (
    <img
      src="/logo-wordmark.svg"
      alt="Kabanalouer"
      width={200}
      height={42}
      className="block h-[42px] w-auto pointer-events-none"
      style={{ marginLeft: -7 }}
    />
  );
}

export default async function Footer() {
  const [t, tc, locale, show, { rows }] = await Promise.all([
    getTranslations("footer"),
    getTranslations("consent"),
    getLocale(),
    getThemeLinkVisibility(),
    getDealsData(),
  ]);
  const isEn = locale === "en";

  // Sous-pied de page : les 8 régions qui ont le plus de chalets publiés (même source que les pages région), puis « Toutes les
  // régions » (/regions). Les types : pages thématiques qui ont au moins un chalet (voir lib/themeLinks.ts). Rangée masquée si vide.
  const countByRegion = new Map<string, number>();
  for (const r of rows) countByRegion.set(r.region, (countByRegion.get(r.region) ?? 0) + 1);
  const regionLinks = [
    ...REGIONS
      .filter((r) => show.activeRegionSlugs.includes(r.slug))
      .sort((a, b) => (countByRegion.get(b.dbValue) ?? 0) - (countByRegion.get(a.dbValue) ?? 0) || a.name.localeCompare(b.name, "fr"))
      .slice(0, 8)
      .map((r) => ({
        href: isEn ? `/en/cabins/${r.slugEn}` : `/chalets/${r.slug}`,
        label: isEn ? r.nameEn : r.name,
      })),
    ...(show.regions ? [{ href: localePath("/regions", locale), label: t("travelers.regions") }] : []),
  ];
  const typeLinks = [
    ...(show.dogFriendly ? [{ href: isEn ? DOG_FRIENDLY_PATH_EN : DOG_FRIENDLY_PATH_FR, label: t("travelers.dogFriendly") }] : []),
    ...(show.accessible ? [{ href: isEn ? ACCESSIBLE_PATH_EN : ACCESSIBLE_PATH_FR, label: t("travelers.accessible") }] : []),
    ...AMENITY_LANDINGS
      .filter((l) => show.amenities[l.key])
      .map((l) => ({ href: isEn ? l.pathEn : l.pathFr, label: t(`types.${AMENITY_TYPE_MESSAGE_KEY[l.key]}`) })),
    ...(show.deals ? [{ href: isEn ? DEALS_PATH_EN : DEALS_PATH_FR, label: t("travelers.deals") }] : []),
  ];

  return (
    <footer className="w-full block overflow-hidden bg-charcoal-50 border-t border-[#ebebeb]">
      <div className="px-6 lg:px-8 pt-14">

        {/* ── Columns ── */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">

          {/* Brand */}
          <div className="md:col-span-1">
            <FooterLogo />
            <p className="text-sm text-charcoal-400 leading-relaxed mt-4 max-w-xs">
              {t("brandDesc")}
            </p>
            <SocialLinks className="mt-3 -ml-3" />
            <div className="mt-3">
              <FooterLangToggle />
            </div>
          </div>

          {/* Voyageurs / Travelers */}
          <div>
            <h2 className="text-xs font-semibold text-charcoal-800 uppercase tracking-[0.08em] mb-4">
              {t("travelers.title")}
            </h2>
            <ul className="text-sm md:space-y-3">
              <FooterLink href={localePath("/", locale)} label={t("travelers.home")} />
              {/* Liens thématiques masqués tant que la page a trop peu de chalets (voir lib/themeLinks.ts) */}
              {show.regions && <FooterLink href={localePath("/regions", locale)} label={t("travelers.regions")} />}
              <FooterLink href={localePath("/comment-ca-marche", locale)} label={t("travelers.howItWorks")} />
            </ul>
          </div>

          {/* Proprios / Owners */}
          <div>
            <h2 className="text-xs font-semibold text-charcoal-800 uppercase tracking-[0.08em] mb-4">
              {t("owners.title")}
            </h2>
            <ul className="text-sm md:space-y-3">
              <FooterLink href={localePath("/devenir-hote", locale)} label={t("owners.listCabin")} />
              <FooterLink href={localePath("/faq-hotes", locale)} label={t("owners.faq")} />
            </ul>
          </div>

          {/* Kabanalouer (conditions et confidentialité : barre du bas) */}
          <div>
            <h2 className="text-xs font-semibold text-charcoal-800 uppercase tracking-[0.08em] mb-4">
              {t("legal.title")}
            </h2>
            <ul className="text-sm md:space-y-3">
              <FooterLink href={localePath("/a-propos", locale)} label={t("legal.about")} />
              <FooterLink href={localePath("/contact", locale)} label={t("legal.contact")} />
              <FooterFeedbackLink label={t("legal.feedback")} />
            </ul>
          </div>
        </div>

        {/* ── Sub-footer : régions et types de chalets ── */}
        {(regionLinks.length > 0 || typeLinks.length > 0) && (
          <div className="border-t border-[#ebebeb] py-8 space-y-4">
            {regionLinks.length > 0 && <SubFooterRow title={t("byRegion")} links={regionLinks} />}
            {typeLinks.length > 0 && <SubFooterRow title={t("byType")} links={typeLinks} />}
          </div>
        )}

        {/* ── Bottom bar ── */}
        <div className="border-t border-[#ebebeb] pt-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-center gap-x-4 gap-y-2 text-xs text-charcoal-400">
            <p>{t("copyright")}</p>
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
              <Link href={localePath("/conditions", locale)} className="tap-area hover:text-charcoal-800 transition-colors">
                {t("legal.terms")}
              </Link>
              <Link href={localePath("/confidentialite", locale)} className="tap-area hover:text-charcoal-800 transition-colors">
                {t("legal.privacy")}
              </Link>
              <ManageCookiesLink label={tc("manage")} className="tap-area hover:text-charcoal-800 transition-colors" />
            </div>
          </div>
          <p className="text-xs text-charcoal-400">
            {t("madeWith")}{" "}
            <svg className="inline w-3.5 h-3.5 text-accent align-[-2px]" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            {" "}{t("inQuebec")}
          </p>
        </div>

        {/* ── Signature décorative : « kabanalouer » en très grand, calé sur la largeur du contenu ──
            Le conteneur (1280 px au plus) mesure la largeur (cqi) : le mot fait 5,4 fois sa taille de police en largeur, donc
            taille = largeur ÷ 5,4 ; il tient pile entre les marges, seul le bas est rogné
            (footer en overflow-hidden, aucun padding sous la signature). Invisible pour les lecteurs d'écran. */}
        <div className="mt-[clamp(32px,5vw,64px)] max-w-[1280px]" style={{ containerType: "inline-size" }}>
          <div
            aria-hidden="true"
            className="-mb-[0.04em] -ml-[0.04em] select-none whitespace-nowrap font-extrabold leading-[.74] tracking-[-0.065em] text-primary"
            style={{ fontFamily: "var(--font-display)", fontSize: "calc(100cqi / 5.4)" }}
          >
            kabanalouer
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <Link
        href={href}
        className="inline-flex items-center min-h-[44px] md:min-h-0 text-charcoal-500 hover:text-charcoal-800 transition-colors"
      >
        {label}
      </Link>
    </li>
  );
}

function SubFooterRow({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline gap-x-4 gap-y-2">
      <h2 className="shrink-0 sm:w-28 text-xs font-semibold text-charcoal-800 uppercase tracking-[0.08em]">
        {title}
      </h2>
      {/* Séparateur « · » après chaque lien sur grand écran seulement : sur
          mobile, les liens passent à la ligne et un point en début de ligne
          aurait l'air d'une puce égarée. */}
      <ul className="flex flex-wrap items-center gap-x-4 sm:gap-x-1 gap-y-1 text-sm">
        {links.map((link, i) => (
          <li key={link.href} className="inline-flex items-center">
            <Link href={link.href} className="inline-block py-1 text-charcoal-500 hover:text-charcoal-800 transition-colors">
              {link.label}
            </Link>
            {i < links.length - 1 && <span className="hidden sm:inline text-charcoal-400 ml-1" aria-hidden="true">·</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
