import Link from "next/link";
import { getDealsData } from "@/lib/dealsData";
import { hasPrice, median } from "@/lib/dealsStats";
import { frInt } from "@/lib/frTypography";
import { localePath } from "@/lib/localePath";
import { regionPath } from "@/lib/placeRouting";
import { computePlaceStats, isRegionIndexed, ownerCount } from "@/lib/placeStats";
import { REGIONS } from "@/lib/regions";

// Bloc « Le chalet au Québec en chiffres » de l'accueil (mot-clé « location chalet québec ») : mêmes données propres à
// Kabanalouer que les pages région (lib/placeStats.ts, fiches publiées, cache 1 h), mais à l'échelle du Québec.
// Rien d'inventé : tout est compté sur les fiches publiées. Une région n'est liée que si sa page est indexée.
const MIN_TABLE_REGION_LISTINGS = 3;

export default async function QuebecInNumbers({ locale }: { locale: string }) {
  const en = locale === "en";
  const { rows, updatedAt } = await getDealsData();
  if (rows.length === 0) return null;

  const money = (n: number) => (en ? `$${n.toLocaleString("en-CA")}` : `${frInt(n)} $`);
  const num = (n: number) => (en ? n.toLocaleString("en-CA") : frInt(n));

  const stats = REGIONS.map((region) => ({ region, s: computePlaceStats(rows, region, updatedAt), indexed: isRegionIndexed(rows, region) }))
    .filter((r) => r.s.count >= MIN_TABLE_REGION_LISTINGS)
    .sort((a, b) => b.s.count - a.s.count || a.region.name.localeCompare(b.region.name, "fr"));

  const prices = rows.filter(hasPrice).map((r) => r.price);
  const priceMin = prices.length ? Math.min(...prices) : null;
  const priceMedian = median(prices);
  const nOwners = ownerCount(rows);
  const nSpa = rows.filter((r) => r.spa).length;
  const nWater = rows.filter((r) => r.direct || r.lake).length;
  const nDogs = rows.filter((r) => r.dogs).length;
  const date = new Date(updatedAt).toLocaleDateString(en ? "en-CA" : "fr-CA", { day: "numeric", month: "long", year: "numeric" });

  const tiles = [
    { value: num(rows.length), label: en ? "cabins listed" : "chalets en ligne" },
    { value: num(stats.length), label: en ? "regions with cabins" : "régions avec chalets" },
    { value: num(nOwners), label: en ? "owners to write to directly" : "propriétaires à qui écrire directement" },
    priceMin !== null ? { value: money(priceMin), label: en ? "lowest price, per night" : "prix le plus bas, par nuit" } : null,
  ].filter((t): t is { value: string; label: string } => !!t);

  const c = en
    ? {
        eyebrow: "Kabanalouer data",
        title: "Cabin rentals in Quebec in numbers",
        caption: "Cabins by region in Quebec: number of cabins, starting price, hot tubs and waterfront",
        colRegion: "Region",
        colCount: "Cabins",
        colFrom: "From",
        colSpa: "Hot tub",
        colWater: "Waterfront",
        perNight: "/night",
        note: `Starting prices of active listings with a price shown, hot tub and waterfront counts per region. Updated ${date}.`,
      }
    : {
        eyebrow: "Données Kabanalouer",
        title: "La location de chalet au Québec en chiffres",
        caption: "Chalets par région au Québec : nombre de chalets, prix de départ, spa et bord de l’eau",
        colRegion: "Région",
        colCount: "Chalets",
        colFrom: "Dès",
        colSpa: "Avec spa",
        colWater: "Bord de l’eau",
        perNight: "/nuit",
        note: `Prix de départ des fiches actives avec prix affiché, spa et bord de l’eau comptés par région. Mis à jour le ${date}.`,
      };

  const answer = en ? (
    <>
      Kabanalouer lists <strong className="font-bold text-charcoal-800">{num(rows.length)} cabins for rent in Quebec</strong>, offered by {num(nOwners)} owners across {num(stats.length)} regions.
      {priceMin !== null && (
        <>
          {" "}Starting prices begin at <strong className="font-bold text-charcoal-800">{money(priceMin)}/night</strong>
          {priceMedian !== null && ` (median ${money(Math.round(priceMedian))})`}.
        </>
      )}
      {nSpa + nWater > 0 && (
        <>
          {" "}{num(nSpa)} {nSpa === 1 ? "has" : "have"} a hot tub, {num(nWater)} {nWater === 1 ? "is" : "are"} on the water{nDogs > 0 ? ` and ${num(nDogs)} accept${nDogs === 1 ? "s" : ""} dogs` : ""}.
        </>
      )}{" "}
      You write directly to the owner, with no service fees.
    </>
  ) : (
    <>
      Kabanalouer compte <strong className="font-bold text-charcoal-800">{num(rows.length)} chalets à louer au Québec</strong>, proposés par {num(nOwners)} propriétaires dans {num(stats.length)} régions.
      {priceMin !== null && (
        <>
          {" "}Les prix de départ commencent à <strong className="font-bold text-charcoal-800">{money(priceMin)}/nuit</strong>
          {priceMedian !== null && ` (prix médian de ${money(Math.round(priceMedian))})`}.
        </>
      )}
      {nSpa + nWater > 0 && (
        <>
          {" "}{num(nSpa)} {nSpa === 1 ? "a" : "ont"} un spa, {num(nWater)} {nWater === 1 ? "est" : "sont"} au bord de l’eau{nDogs > 0 ? ` et ${num(nDogs)} ${nDogs === 1 ? "accepte" : "acceptent"} les chiens` : ""}.
        </>
      )}{" "}
      Vous écrivez directement au propriétaire, sans frais de service.
    </>
  );

  return (
    <section className="w-full bg-white">
      <div className="mx-auto max-w-[1280px] px-[clamp(16px,4vw,56px)]">
        <div className="border-t border-[var(--border-1)] pt-[clamp(64px,8vw,112px)]">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">{c.eyebrow}</p>
          <h2 className="mt-2 max-w-[820px] text-balance text-[length:var(--fs-display)] font-extrabold leading-[1.02] tracking-[-0.04em] text-charcoal-800">
            {c.title}
          </h2>
          <p className="mt-6 max-w-[68ch] text-[length:clamp(17px,1.5vw,19px)] leading-[1.6] text-charcoal-600">{answer}</p>

          <dl className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {tiles.map((t) => (
              <div key={t.label} className="flex flex-col rounded-[var(--radius-xl)] bg-charcoal-50 p-5">
                <dd className="order-1 whitespace-nowrap text-[length:clamp(28px,3.4vw,40px)] font-extrabold leading-none tracking-[-0.04em] text-charcoal-800">{t.value}</dd>
                <dt className="order-2 mt-2 text-sm text-charcoal-600">{t.label}</dt>
              </div>
            ))}
          </dl>

          <div className="mt-8 max-w-[960px] overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-1)]">
            <table className="w-full min-w-[560px] text-left text-sm sm:text-base">
              <caption className="sr-only">{c.caption}</caption>
              <thead className="bg-charcoal-50 text-xs uppercase tracking-[0.06em] text-charcoal-400">
                <tr>
                  <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{c.colRegion}</th>
                  <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{c.colCount}</th>
                  <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{c.colFrom}</th>
                  <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{c.colSpa}</th>
                  <th scope="col" className="px-3 py-3 font-semibold sm:px-4">{c.colWater}</th>
                </tr>
              </thead>
              <tbody>
                {stats.map(({ region, s, indexed }) => {
                  const name = en ? region.nameEn : region.name;
                  return (
                    <tr key={region.slug} className="border-t border-[var(--border-1)]">
                      <th scope="row" className="px-3 py-3 font-semibold sm:px-4">
                        {indexed ? (
                          <Link href={regionPath(region, locale)} className="tap-area text-charcoal-800 underline-offset-2 hover:underline">{name}</Link>
                        ) : (
                          name
                        )}
                      </th>
                      <td className="px-3 py-3 tabular-nums sm:px-4">{s.count}</td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums sm:px-4">{s.prixMin !== null ? `${money(s.prixMin)}${c.perNight}` : "—"}</td>
                      <td className="px-3 py-3 tabular-nums sm:px-4">{s.themes.spa > 0 ? s.themes.spa : "—"}</td>
                      <td className="px-3 py-3 tabular-nums sm:px-4">{s.themes.eau > 0 ? s.themes.eau : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 max-w-[960px] text-sm text-charcoal-400">{c.note}</p>
          <Link href={localePath("/regions", locale)} className="tap-area mt-3 inline-block text-[15px] font-bold text-link transition-colors hover:text-action-hover">
            {en ? "See all regions →" : "Voir toutes les régions →"}
          </Link>
        </div>
      </div>
    </section>
  );
}
