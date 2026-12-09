import bordDeLEau from "./bord-de-l-eau";
import avecSpa from "./avec-spa";
import avecPiscine from "./avec-piscine";
import groupe20 from "./groupe-20-personnes";
import chiensAcceptes from "./chiens-acceptes";
import avecSauna from "./avec-sauna";
import tableDeBillard from "./table-de-billard";
import borneDeRecharge from "./borne-de-recharge";
import teletravail from "./teletravail";
import accessibleMobiliteReduite from "./accessible-mobilite-reduite";
import { TO_PROVIDE, isThemeContentReady, type ThemeContent } from "./types";

export { TO_PROVIDE, isThemeContentReady };
export type { ThemeContent };

// Autres thèmes : même structure, textes à fournir par Simon thème par thème. Tant que `guide` et `faq` valent
// « [À FOURNIR] », la nouvelle version n'est pas activée : leurs pages gardent le gabarit actuel (AmenityLanding,
// ComboLanding, DogFriendlyLanding…).
function pending(
  slug: string,
  label: string,
  labelPlural: string,
  breadcrumbLabel: string,
  h1Base: string,
  titleOwner: string
): ThemeContent {
  return { slug, label, labelPlural, breadcrumbLabel, h1Base, active: false, guide: TO_PROVIDE, faq: TO_PROVIDE, titleOwner };
}

export const THEMES: ThemeContent[] = [
  bordDeLEau,
  avecSpa,
  chiensAcceptes,
  avecSauna,
  tableDeBillard,
  borneDeRecharge,
  teletravail,
  accessibleMobiliteReduite,
  avecPiscine,
  groupe20,
  pending("pas-cher", "pas cher", "chalets pas chers", "Pas chers", "Location de chalet pas cher", "Votre chalet est abordable ? Ajoutez-le gratuitement"),
];

// Thèmes dont la nouvelle version du gabarit est activée (contenu fourni)
export function getActiveTheme(slug: string): ThemeContent | undefined {
  return THEMES.find((t) => t.slug === slug && isThemeContentReady(t));
}
