import { getComboThemeBySlug } from "@/lib/comboLandings";
import { getRegionByEnSlug, getRegionBySlug } from "@/lib/regions";
import { expandSaintSlug } from "@/lib/normalizeCityName";

// Anciennes adresses anglaises /en/chalets/… (slugs français) → adresse anglaise actuelle /en/cabins/…, en une seule
// redirection. Utilise les tables existantes : régions (lib/regions.ts), thèmes (lib/comboLandings.ts) et
// l'expansion st-/ste- → saint-/sainte- (lib/normalizeCityName.ts). En anglais le thème vient avant la région.
export function legacyEnChaletsTarget(segments: string[]): string {
  const base = "/en/cabins";
  const enc = (parts: string[]) => parts.map(encodeURIComponent).join("/");
  const themeOf = (s: string) => getComboThemeBySlug(s, false) ?? getComboThemeBySlug(s, true);
  // « quebec » : ancien slug FR de la région (devenu « capitale-nationale », voir lib/regions.ts)
  const regionOf = (s: string) => getRegionBySlug(s === "quebec" ? "capitale-nationale" : s) ?? getRegionByEnSlug(s);
  const city = (s: string) => expandSaintSlug(s) ?? s;

  const [first, ...rest] = segments;
  if (!first) return base;

  // Thème en premier : /chalets/bord-de-l-eau[/région[/ville[/…]]]
  const theme0 = themeOf(first);
  if (theme0) {
    const [r, c, ...more] = rest;
    if (!r) return `${base}/${theme0.slugEn}`;
    const region = regionOf(r);
    if (!region) return `${base}/${enc([theme0.slugEn, ...rest])}`;
    return `${base}/${enc([theme0.slugEn, region.slugEn, ...(c ? [city(c)] : []), ...more])}`;
  }

  const region = regionOf(first);
  // Ni thème ni région : annonce à lien plat ou identifiant, on garde les segments tels quels
  if (!region) return `${base}/${enc(segments)}`;

  const [second, third, ...more] = rest;
  if (!second) return `${base}/${region.slugEn}`;

  // Ancienne forme /chalets/{région}/{thème} → thème en premier
  const theme2 = themeOf(second);
  if (theme2) return `${base}/${theme2.slugEn}/${region.slugEn}`;

  const cityPart = city(second);
  if (!third) return `${base}/${enc([region.slugEn, cityPart])}`;

  // Ancienne forme /chalets/{région}/{ville}/{thème} → thème en premier
  const theme3 = themeOf(third);
  if (theme3 && more.length === 0) return `${base}/${enc([theme3.slugEn, region.slugEn, cityPart])}`;

  return `${base}/${enc([region.slugEn, cityPart, third, ...more])}`;
}
