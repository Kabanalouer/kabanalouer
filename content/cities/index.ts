// Textes des villes « destination » indexées : un fichier par ville. Clé = région/ville.
import { intro as c_mont_tremblant } from "./mont-tremblant";
import { intro as c_morin_heights } from "./morin-heights";
import { intro as c_sainte_agathe_des_monts } from "./sainte-agathe-des-monts";
import { intro as c_val_david } from "./val-david";
import { intro as c_magog } from "./magog";
import { intro as c_north_hatley } from "./north-hatley";
import { intro as c_orford } from "./orford";
import { intro as c_saint_come } from "./saint-come";
import { intro as c_saint_donat } from "./saint-donat";
import { intro as c_saint_alexis_des_monts } from "./saint-alexis-des-monts";
import { intro as c_saint_mathieu_du_parc } from "./saint-mathieu-du-parc";
import { intro as c_shawinigan } from "./shawinigan";
import { intro as c_gaspe } from "./gaspe";
import { intro as c_beaupre } from "./beaupre";
import { intro as c_saint_raymond } from "./saint-raymond";

const INTROS: Record<string, string> = {
  "laurentides/mont-tremblant": c_mont_tremblant,
  "laurentides/morin-heights": c_morin_heights,
  "laurentides/sainte-agathe-des-monts": c_sainte_agathe_des_monts,
  "laurentides/val-david": c_val_david,
  "cantons-de-lest/magog": c_magog,
  "cantons-de-lest/north-hatley": c_north_hatley,
  "cantons-de-lest/orford": c_orford,
  "lanaudiere/saint-come": c_saint_come,
  "lanaudiere/saint-donat": c_saint_donat,
  "mauricie/saint-alexis-des-monts": c_saint_alexis_des_monts,
  "mauricie/saint-mathieu-du-parc": c_saint_mathieu_du_parc,
  "mauricie/shawinigan": c_shawinigan,
  "gaspesie/gaspe": c_gaspe,
  "capitale-nationale/beaupre": c_beaupre,
  "capitale-nationale/saint-raymond": c_saint_raymond,
};

export const getCityIntro = (regionSlug: string, citySlug: string): string | undefined => INTROS[`${regionSlug}/${citySlug}`];
