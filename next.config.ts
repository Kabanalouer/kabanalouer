import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// Pages thème/combo dont l'URL est /chalets/<thème>/<région>[/<ville>] (voir lib/comboLandings.ts, lib/amenityLandings.ts)
const THEME_SLUGS = "avec-spa|avec-sauna|avec-piscine|groupe-20-personnes|bord-de-l-eau|table-de-billard|borne-de-recharge|teletravail|chiens-acceptes|accessible-mobilite-reduite|pas-cher";

const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Le site n'utilise ni caméra, ni micro, ni capteurs ; paiement laissé au site et à Stripe
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(self \"https://js.stripe.com\")" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Next.js requires unsafe-inline + unsafe-eval; Google Maps needs *.googleapis.com
      // *.googletagmanager.com : script gtag.js (Google Analytics 4)
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' *.googleapis.com *.gstatic.com *.googletagmanager.com connect.facebook.net js.stripe.com challenges.cloudflare.com",
      "style-src 'self' 'unsafe-inline' fonts.googleapis.com challenges.cloudflare.com",
      "font-src 'self' fonts.gstatic.com data:",
      // img: allow HTTPS broadly (Unsplash, Supabase storage, Google Maps tiles)
      "img-src 'self' data: blob: https:",
      // *.google-analytics.com/*.googletagmanager.com : envoi des événements GA4
      // *.gstatic.com / *.google.com / data: / blob: : requis par les cartes
      // Google vectorielles (Map ID) — sans eux, le fond de carte reste vide.
      "connect-src 'self' *.supabase.co wss://*.supabase.co *.googleapis.com *.gstatic.com *.google.com data: blob: api.stripe.com hooks.stripe.com challenges.cloudflare.com *.google-analytics.com *.googletagmanager.com connect.facebook.net www.facebook.com",
      "frame-src 'self' js.stripe.com hooks.stripe.com challenges.cloudflare.com",
      "worker-src 'self' blob:",
      "child-src blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  images: {
    // AVIF d'abord (≈ 30 % plus léger que WebP à qualité égale), WebP en repli.
    // 85 = grandes photos d'en-tête des pages région et thème (60 laissait des traces de compression
    // sur grand écran), 60 = autres éléments LCP, 75 = défaut de next/image.
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75, 85],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "fgdwhbemzmccchemtzog.supabase.co" },
      // Une annonce qu'on vient d'importer d'Airbnb garde les photos de son CDN
      // (.muscache.com) jusqu'au passage du cron /api/cron/rehost-photos
      // (≤ 10 min), qui les rapatrie sur Supabase Storage. Sans cette entrée,
      // elles seraient cassées pendant ce délai.
      { protocol: "https", hostname: "*.muscache.com" },
      // Photo de profil des comptes créés avec Google (lh3.googleusercontent.com/a/…, jamais tout le domaine : n'importe qui peut y héberger un fichier) : sans cette entrée,
      // l'optimiseur d'images répond 400 et la photo du proprio s'affiche en image cassée.
      { protocol: "https", hostname: "lh3.googleusercontent.com", pathname: "/a/**" },
    ],
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Aperçu privé des fiches en brouillon : jamais indexé, même si le lien fuit (en plus de la balise noindex des pages)
      { source: "/apercu/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/en/preview/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
    ];
  },
  // Contourne un comportement de routage confirmé où une route dynamique
  // imbriquée/catch-all déclarée directement à la racine de app/ (sans
  // ancêtre dynamique, ex. app/chalets/[...segments]) ne correspond qu'à
  // exactement 1 segment en production, jamais à plusieurs, alors que la
  // même route déclarée sous app/[locale]/... fonctionne pour n'importe quel
  // nombre de segments. Confirmé par des tests de diagnostic répétés
  // (logs Vercel, plusieurs déploiements, y compris un build sans cache) —
  // voir app/chalets/[...segments]/page.tsx. Ces réécritures redirigent en
  // interne (URL affichée inchangée) vers l'implémentation identique servie
  // sous app/[locale]/chalets/[...segments]/page.tsx, qui fonctionne
  // correctement. Portée volontairement limitée à exactement 1, 2 ou 3
  // segments pour ne jamais toucher /chalets (recherche, 0 segment).
  // L'ancienne route dédiée /chalets/ville/[slug] (2 segments avec un
  // premier segment littéral "ville") a été retirée le 2026-09-17 — son URL
  // aurait autrement été interceptée par la réécriture générique ci-dessous
  // (les réécritures sans phase explicite, comme ici, sont résolues par
  // Next.js avant ses propres routes dynamiques). Les anciens liens
  // /chalets/ville/[slug] redirigent maintenant vers le nouveau chemin
  // région-scopé via renderTwoSegments() dans le fichier catch-all.
  async rewrites() {
    return [
      { source: "/chalets/:a",       destination: "/fr/chalets/:a" },
      { source: "/chalets/:a/:b",    destination: "/fr/chalets/:a/:b" },
      { source: "/chalets/:a/:b/:c", destination: "/fr/chalets/:a/:b/:c" },
    ];
  },
  async redirects() {
    return [
      { source: "/en/chalets",           destination: "/en/cabins",        permanent: true },
      // /en/chalets/:path* : traduit par app/[locale]/chalets/[...segments]/page.tsx (lib/legacyEnRedirect.ts), en une seule redirection
      // Adresses anglaises sans le préfixe /en (Google les a trouvées) : 308 vers /en/cabins/…
      { source: "/cabins/:path*",        destination: "/en/cabins/:path*", permanent: true },
      // Renommage région « quebec » → « capitale-nationale » (2026-12-03, SEO : /chalets/quebec
      // concurrençait l'accueil), voir lib/regions.ts. Chaque ancienne URL va DIRECTEMENT à sa
      // nouvelle adresse (une seule redirection) : les pages thème/combo vivent à
      // /chalets/<thème>/<région>[/<ville>], on y va sans passer par /chalets/capitale-nationale/<thème>.
      { source: "/chalets/quebec/:theme(" + THEME_SLUGS + ")/:path*", destination: "/chalets/:theme/capitale-nationale/:path*", permanent: true },
      { source: "/chalets/quebec/:city/:theme(" + THEME_SLUGS + ")", destination: "/chalets/:theme/capitale-nationale/:city", permanent: true },
      { source: "/chalets/:theme(" + THEME_SLUGS + ")/quebec/:path*", destination: "/chalets/:theme/capitale-nationale/:path*", permanent: true },
      { source: "/chalets/quebec",                destination: "/chalets/capitale-nationale",  permanent: true },
      { source: "/chalets/quebec/:path*",         destination: "/chalets/capitale-nationale/:path*", permanent: true },
      { source: "/en/cabins/capitale-nationale",  destination: "/en/cabins/quebec-city-region", permanent: true },
      // URL fantômes /night et /month (texte de prix « /night », « /month » lu comme un lien par Google) : aucun lien réel, renvoyées à l'accueil
      { source: "/night",               destination: "/",                 permanent: true },
      { source: "/month",               destination: "/",                 permanent: true },
      { source: "/en/devenir-hote",      destination: "/en/become-a-host", permanent: true },
      { source: "/en/a-propos",          destination: "/en/about",         permanent: true },
      { source: "/en/comment-ca-marche", destination: "/en/how-it-works",  permanent: true },
      // Page Tarifs retirée (2026-09-30) : redirigée vers la page proprio
      { source: "/tarifs",               destination: "/devenir-hote",     permanent: true },
      { source: "/en/tarifs",            destination: "/en/become-a-host", permanent: true },
      { source: "/en/pricing",           destination: "/en/become-a-host", permanent: true },
      { source: "/en/faq-hotes",         destination: "/en/owner-faq",     permanent: true },
      { source: "/en/conditions",        destination: "/en/terms",         permanent: true },
      { source: "/en/confidentialite",   destination: "/en/privacy",       permanent: true },
    ];
  },
};

export default withNextIntl(nextConfig);
