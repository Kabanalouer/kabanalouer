import { permanentRedirect } from "next/navigation";
import ChaletPage, { generateMetadata as sharedMetadata } from "@/app/chalets/[...segments]/page";
import { legacyEnChaletsTarget } from "@/lib/legacyEnRedirect";

export const dynamic = "force-dynamic";

type Props = Parameters<typeof ChaletPage>[0];
type LocaleProps = Omit<Props, "params"> & { params: Promise<{ locale: string; segments: string[] }> };

// /chalets/… (français) : la page partagée. /en/chalets/… : ancien préfixe anglais aux slugs français, une seule
// redirection 308 vers l'adresse /en/cabins/… actuelle (/en/cabins/… est servi par app/[locale]/cabins).
export async function generateMetadata(props: LocaleProps) {
  const { locale } = await props.params;
  if (locale === "en") return {};
  return sharedMetadata(props as Props);
}

export default async function Page(props: LocaleProps) {
  const { locale, segments } = await props.params;
  if (locale === "en") {
    const query = new URLSearchParams();
    const sp = props.searchParams ? await props.searchParams : {};
    for (const [key, value] of Object.entries(sp)) {
      for (const v of Array.isArray(value) ? value : value === undefined ? [] : [value]) query.append(key, v);
    }
    const qs = query.toString();
    permanentRedirect(`${legacyEnChaletsTarget(segments)}${qs ? `?${qs}` : ""}`);
  }
  return <ChaletPage {...(props as Props)} />;
}
