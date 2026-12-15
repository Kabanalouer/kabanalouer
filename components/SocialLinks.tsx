import { useTranslations } from "next-intl";
import { SOCIAL_LINKS, SOCIAL_NETWORKS, type SocialNetwork } from "@/lib/socialLinks";

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true" focusable="false">
      <path d="M13.5 21.9v-8.2h2.8l.45-3.3H13.5V8.3c0-.95.27-1.6 1.63-1.6h1.74V3.75c-.3-.04-1.33-.13-2.53-.13-2.5 0-4.2 1.53-4.2 4.33v2.45H7.3v3.3h2.84v8.2h3.36z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-5 h-5" aria-hidden="true" focusable="false">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

const ICONS: Record<SocialNetwork, () => React.JSX.Element> = {
  facebook: FacebookIcon,
  instagram: InstagramIcon,
};

// Icônes Facebook / Instagram : même gabarit que les liens du pied de page
// (gris charbon, survol plus foncé), zone tactile de 44 px.
export default function SocialLinks({ className = "" }: { className?: string }) {
  const t = useTranslations("social");
  return (
    <ul className={`flex items-center gap-1 ${className}`}>
      {SOCIAL_NETWORKS.map((network) => {
        const Icon = ICONS[network];
        return (
          <li key={network}>
            <a
              href={SOCIAL_LINKS[network]}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t(network)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-charcoal-500 transition-colors hover:bg-charcoal-100 hover:text-charcoal-800"
            >
              <Icon />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

// Petit bloc discret « Suivez-nous » + icônes, pour les écrans de confirmation.
export function FollowUsBlock({ className = "" }: { className?: string }) {
  const t = useTranslations("social");
  return (
    <div className={`flex items-center justify-center gap-1 text-sm text-charcoal-400 ${className}`}>
      <span>{t("followUs")}</span>
      <SocialLinks />
    </div>
  );
}

const NETWORK_NAMES: Record<SocialNetwork, string> = { facebook: "Facebook", instagram: "Instagram" };

// Deux boutons avec icône et nom du réseau (page Contact), mêmes liens et mêmes aria-label que le pied de page.
export function SocialButtons({ className = "" }: { className?: string }) {
  const t = useTranslations("social");
  return (
    <ul className={`flex flex-wrap gap-3 ${className}`}>
      {SOCIAL_NETWORKS.map((network) => {
        const Icon = ICONS[network];
        return (
          <li key={network}>
            <a
              href={SOCIAL_LINKS[network]}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t(network)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-2)] bg-white px-4 text-sm font-semibold text-charcoal-800 transition-colors hover:border-charcoal-800 focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]"
            >
              <Icon />
              {NETWORK_NAMES[network]}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
