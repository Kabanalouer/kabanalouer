import { SITE_URL } from "@/lib/siteUrl";
import { REGIONS } from "@/lib/regions";
import { AMENITY_LANDINGS } from "@/lib/amenityLandings";
import { DEALS_PATH_EN, DEALS_PATH_FR } from "@/lib/promoLabel";
import { DOG_FRIENDLY_PATH_EN } from "@/lib/dogPolicy";
import { ACCESSIBLE_PATH_EN } from "@/lib/accessibility";
import { getThemeLinkVisibility } from "@/lib/themeLinks";
import { allActiveCombos, comboLinkLabel, comboPath, getComboIndex, getComboThemeBySlug, isThemeLandingCityCombo } from "@/lib/comboLandings";
import { indexableThemeCities, indexableThemeRegions, themePath } from "@/lib/themeRouting";
import { indexableDealsRegions, dealsPath } from "@/lib/dealsRouting";
import { getDealsData } from "@/lib/dealsData";
import { indexedCities, isRegionIndexed } from "@/lib/placeStats";
import { cityPath, regionPath } from "@/lib/placeRouting";

// llms.txt (guide des pages pour les agents IA). Généré plutôt que statique :
// les pages par type, région et région/ville × type n'y figurent que
// lorsqu'elles existent et ont du contenu (mêmes règles que le pied de page
// et le sitemap). Remplace l'ancien public/llms.txt.
export const revalidate = 600;

export async function GET() {
  const [visibility, comboIndex, placeData] = await Promise.all([getThemeLinkVisibility(), getComboIndex(), getDealsData()]);
  const url = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;

  const themeLines: string[] = [];
  if (visibility.dogFriendly) {
    themeLines.push(`- [Location de chalet qui accepte les chiens](${url("/chalets/chiens-acceptes")}) : chalets où les chiens sont acceptés, avec le nombre maximum de chiens, les restrictions de poids et les frais de chaque chalet`);
  }
  if (visibility.accessible) {
    themeLines.push(`- [Location de chalet accessible aux personnes à mobilité réduite](${url("/chalets/accessible-mobilite-reduite")}) : chalets adaptés, avec le détail de l'entrée, de la salle de bain, de la chambre et de la circulation (mesures en cm et en pouces)`);
  }
  for (const l of AMENITY_LANDINGS) {
    if (visibility.amenities[l.key]) themeLines.push(`- [${l.h1Fr}](${url(l.pathFr)}) : ${l.metaDescriptionFr}`);
  }
  if (visibility.deals) {
    themeLines.push(`- [Location de chalet pas cher au Québec](${url(DEALS_PATH_FR)}) : les chalets les moins chers (prix par nuit et par personne) et les promos en cours`);
  }

  // Seulement les pages région indexées (comme le sitemap) : une page noindex n'a pas à être proposée aux agents IA
  const indexedRegions = REGIONS.filter((r) => visibility.activeRegionSlugs.includes(r.slug) && isRegionIndexed(placeData.rows, r));
  const regionCount = (dbValue: string) => placeData.rows.filter((x) => x.region === dbValue).length;
  const regionLines = indexedRegions.map((r) => `- [Location de chalet ${r.locative}](${url(regionPath(r, "fr"))}) : ${regionCount(r.dbValue)} chalets`);
  const cities = indexedCities(placeData.rows).sort((a, b) => b.count - a.count);
  const cityLines = cities.map((c) => `- [Location de chalet à ${c.city}](${url(cityPath(c.region, c.slug, "fr"))}) : ${c.count} chalets à ${c.city} et dans les environs (${c.region.name})`);

  const combos = allActiveCombos(comboIndex);
  const comboLine = (l: (typeof combos)[number]) =>
    `- [${comboLinkLabel(l, false)}](${url(comboPath(l.theme, l.region, l.city, false))}) : ${l.count} chalets`;
  const themeRegionLines = (await indexableThemeRegions()).map(
    (c) => `- [Chalets ${c.target.theme.label.replace(/^qui accepte/, "qui acceptent")} ${c.target.region?.locative}](${url(themePath(c.target))}) : ${c.count} chalets`
  );
  const dealsRegions = await indexableDealsRegions();
  const dealsRegionLinesFr = dealsRegions.map((d) => `- [Chalets pas chers ${d.region.locative}](${url(dealsPath(d.region, "fr"))}) : ${d.count} chalets à petit prix`);
  const dealsRegionLinesEn = dealsRegions.map((d) => `- [Cheap cabins in ${d.region.nameEn}](${url(dealsPath(d.region, "en"))}): ${d.count} cabins`);
  const regionComboLines = [...combos.filter((l) => !l.city && !isThemeLandingCityCombo(l)).map(comboLine), ...themeRegionLines, ...dealsRegionLinesFr];
  const themeCityLines = (await indexableThemeCities()).map(
    (c) => `- [Chalets ${c.target.theme.label.replace(/^qui accepte/, "qui acceptent")} à ${c.target.city}](${url(themePath(c.target))}) : ${c.count} chalets`
  );
  const cityComboLines = [...combos.filter((l) => l.city && !isThemeLandingCityCombo(l)).map(comboLine), ...themeCityLines];

  // Mêmes pages en anglais (agents IA qui répondent en anglais)
  const themeLinesEn: string[] = [];
  if (visibility.dogFriendly) themeLinesEn.push(`- [Dog-friendly cabin rentals](${url(DOG_FRIENDLY_PATH_EN)}): cabins that accept dogs, with each cabin's maximum number of dogs, weight limits and fees`);
  if (visibility.accessible) themeLinesEn.push(`- [Wheelchair-accessible cabin rentals](${url(ACCESSIBLE_PATH_EN)}): accessible cabins with entrance, bathroom, bedroom and circulation details`);
  for (const l of AMENITY_LANDINGS) {
    if (visibility.amenities[l.key]) themeLinesEn.push(`- [${l.h1En}](${url(l.pathEn)}): ${l.metaDescriptionEn}`);
  }
  if (visibility.deals) themeLinesEn.push(`- [Cheap cabin rentals in Quebec](${url(DEALS_PATH_EN)}): the lowest-priced cabins (per night and per person) and current deals`);
  const regionLinesEn = indexedRegions.map((r) => `- [Cabin rentals in ${r.nameEn}](${url(regionPath(r, "en"))}): ${regionCount(r.dbValue)} cabins`);
  const cityLinesEn = cities.map((c) => `- [Cabin rentals in ${c.city}](${url(cityPath(c.region, c.slug, "en"))}): ${c.count} cabins in ${c.city} and nearby (${c.region.nameEn})`);
  const enLabel = (t: { slug: string }) => getComboThemeBySlug(t.slug, false)?.linkEn ?? t.slug;
  const themeEnRegionLines = (await indexableThemeRegions()).map((c) => `- [${enLabel(c.target.theme)} in ${c.target.region?.nameEn}](${url(themePath(c.target, "en"))}): ${c.count} cabins`);
  const themeEnCityLines = (await indexableThemeCities()).map((c) => `- [${enLabel(c.target.theme)} in ${c.target.city}](${url(themePath(c.target, "en"))}): ${c.count} cabins`);
  const comboLinesEn = [
    ...combos.filter((l) => !isThemeLandingCityCombo(l)).map((l) => `- [${comboLinkLabel(l, true)}](${url(comboPath(l.theme, l.region, l.city, true))}): ${l.count} cabins`),
    ...themeEnRegionLines,
    ...dealsRegionLinesEn,
    ...themeEnCityLines,
  ];

  const section = (title: string, lines: string[]) => (lines.length ? [`## ${title}`, "", ...lines, ""] : []);

  const body = [
    "# Kabanalouer",
    "",
    "> Kabanalouer est une marketplace de location de chalets au Québec, sans commission, permettant un contact direct entre voyageurs et proprios.",
    "",
    "## Pages principales",
    "",
    `- [Accueil](${SITE_URL}) : recherche de chalets par région`,
    `- [Chalets](${url("/chalets")}) : liste complète des chalets disponibles`,
    `- [Devenir proprio](${url("/devenir-hote")}) : inscrire son chalet sur la plateforme`,
    `- [Comment ça marche](${url("/comment-ca-marche")}) : fonctionnement pour voyageurs et propriétaires`,
    `- [FAQ propriétaires](${url("/faq-hotes")}) : questions fréquentes pour les proprios`,
    `- [À propos](${url("/a-propos")}) : présentation de Kabanalouer`,
    `- [Sitemap](${url("/sitemap.xml")}) : liste complète des pages, y compris chaque fiche de chalet`,
    "",
    ...section("Chalets par type", themeLines),
    ...section("Chalets par région", regionLines),
    ...section("Chalets par ville", cityLines),
    ...section("Chalets par région et par type", regionComboLines),
    ...section("Chalets par ville et par type", cityComboLines),
    "## À propos",
    "",
    "Kabanalouer connecte directement les voyageurs et les propriétaires de chalets au Québec, sans frais de plateforme sur les réservations. Chaque fiche de chalet inclut les équipements, la capacité, les conditions (chiens acceptés avec nombre maximum, poids et frais, tabac, accessibilité aux personnes à mobilité réduite, arrivée/départ) et les coordonnées pour contacter le proprio directement. Les versions anglaises des pages sont sous /en/cabins.",
    "",
    "## English",
    "",
    "Kabanalouer is a commission-free cabin rental marketplace in Quebec: travellers contact cabin owners directly, with no service fees.",
    "",
    `- [Home](${url("/en")}): search cabins by region`,
    `- [Cabins](${url("/en/cabins")}): all available cabins`,
    `- [List your cabin](${url("/en/become-a-host")}): for cabin owners`,
    `- [How it works](${url("/en/how-it-works")}): for travellers and owners`,
    `- [Owner FAQ](${url("/en/owner-faq")}): frequently asked questions for owners`,
    `- [About](${url("/en/about")}): about Kabanalouer`,
    "",
    ...section("Cabins by type", themeLinesEn),
    ...section("Cabins by region", regionLinesEn),
    ...section("Cabins by town", cityLinesEn),
    ...section("Cabins by region or town and type", comboLinesEn),
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
