"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { containsUrlLike } from "@/lib/url";
import { localePath } from "@/lib/localePath";

// Avertissement non bloquant : une adresse écrite dans un texte libre ne devient
// jamais un lien cliquable. Il invite le proprio à utiliser le champ « Site web »
// de son profil (#site-web, sur la page Mon profil).
export default function LinkInTextWarning({
  text,
  kind,
  onProfilePage = false,
}: {
  text: string;
  kind: "description" | "bio";
  onProfilePage?: boolean;
}) {
  const t = useTranslations("linkWarning");
  const locale = useLocale();
  if (!containsUrlLike(text)) return null;

  const linkClass = "font-semibold underline underline-offset-2";
  return (
    <p role="status" className="mt-2 rounded-xl border border-warning-200 bg-warning-50 px-4 py-2.5 text-sm text-warning-800">
      {t.rich(kind, {
        link: (chunks) =>
          onProfilePage ? (
            <a href="#site-web" className={linkClass}>{chunks}</a>
          ) : (
            <Link href={localePath("/dashboard/profile#site-web", locale)} className={linkClass}>{chunks}</Link>
          ),
      })}
    </p>
  );
}
