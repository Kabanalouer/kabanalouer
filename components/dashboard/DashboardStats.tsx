"use client";

import { useEffect, useState, useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatDecimal, formatPercent } from "@/lib/formatNumber";

type Period = "7d" | "30d" | "year" | "all";

interface Stats {
  period: Period;
  trackedSince: string | null;
  listingCount: number;
  onlineDays: number | null;
  views: number;
  viewsPrev: number | null;
  viewsPartial: boolean;
  contacts: number;
  contactsPrev: number | null;
  responseRate: number | null;
  avgResponseMs: number | null;
  conversion: number | null;
  totalReviews: number;
  avgRating: number | null;
  google: { rating: number; count: number } | null;
}

const ICON_CLASS = "w-5 h-5 text-charcoal-300";
const Icon = ({ d }: { d: string }) => (
  <svg className={ICON_CLASS} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);
const ICONS = {
  eye: "M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178zM15 12a3 3 0 11-6 0 3 3 0 016 0z",
  chat: "M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z",
  check: "M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  clock: "M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z",
  trend: "M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941",
  star: "M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
};

const STAR_PATH = "M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.8 4.8 17.6l1-5.8L1.5 7.7l5.9-.9L10 1.5z";

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5 mb-1" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} className={`w-3.5 h-3.5 fill-current ${i <= Math.round(rating) ? "text-star" : "text-[#ebebeb]"}`} viewBox="0 0 20 20">
          <path d={STAR_PATH} />
        </svg>
      ))}
    </div>
  );
}

export default function DashboardStats({ listings = [] }: { listings?: { id: string; title: string }[] }) {
  const t = useTranslations("dashboard.stats");
  const locale = useLocale();
  const [period, setPeriod] = useState<Period>("all");
  const [selectedListingId, setSelectedListingId] = useState<string>("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const PERIODS: { value: Period; label: string }[] = [
    { value: "7d", label: t("period7days") },
    { value: "30d", label: t("period30days") },
    { value: "year", label: t("periodThisYear") },
    { value: "all", label: t("periodAllTime") },
  ];

  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-CA" : "fr-CA");
  const dateLabel = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(locale === "en" ? "en-CA" : "fr-CA", { day: "numeric", month: "long" });

  const formatResponseTime = useCallback((ms: number | null): string => {
    if (ms === null) return "—";
    const totalMin = Math.max(1, Math.round(ms / 60_000));
    if (totalMin < 60) return t("responseMinutes", { m: totalMin });
    const totalH = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (totalH < 24) return m === 0 ? t("responseHours", { h: totalH }) : t("responseHoursMinutes", { h: totalH, m });
    const d = Math.floor(totalH / 24);
    const h = totalH % 24;
    return h === 0 ? t("responseDays", { d }) : t("responseDaysHours", { d, h });
  }, [t]);

  const fetchStats = useCallback(async (p: Period, listingId: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ period: p });
      if (listingId) params.set("listingId", listingId);
      const res = await fetch(`/api/dashboard/stats?${params.toString()}`);
      if (res.ok) setStats(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchStats(period, selectedListingId); }, [period, selectedListingId, fetchStats]);

  const today = new Date().toISOString().slice(0, 10);
  const trackedSince = stats?.trackedSince ?? today;

  // Comparaison avec la période précédente : montrée seulement quand elle est positive.
  const gain = (now: number | undefined, prev: number | null | undefined) => (now != null && prev != null && now > prev ? now - prev : null);
  const viewsGain = gain(stats?.views, stats?.viewsPrev);
  const contactsGain = gain(stats?.contacts, stats?.contactsPrev);

  const contactsSub = (stats?.contacts ?? 0) > 0
    ? t("contactsSub")
    : stats?.onlineDays != null && stats.onlineDays < 30 ? t("contactsEmptyNew") : t("contactsEmpty");

  const showRespondTip = stats?.responseRate != null && stats.responseRate < 90;

  return (
    <div className="mb-10">
      {/* Listing filter — only shown when 2+ listings */}
      {listings.length >= 2 && (
        <div className="mb-4">
          <select
            value={selectedListingId}
            onChange={(e) => setSelectedListingId(e.target.value)}
            className="max-w-full truncate text-sm px-4 py-1.5 rounded-full font-medium border bg-white text-charcoal-600 border-[#ebebeb] hover:border-charcoal-300 transition-colors appearance-none pr-8 cursor-pointer"
            style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%239ca3af' stroke-width='1.75'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19.5 8.25l-7.5 7.5-7.5-7.5'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 0.6rem center", backgroundSize: "1rem" }}
          >
            <option value="">{t("allListings")}</option>
            {listings.map((l) => (
              <option key={l.id} value={l.id}>{l.title}</option>
            ))}
          </select>
        </div>
      )}
      {/* En ligne depuis N jours · note Google */}
      {stats && (stats.onlineDays !== null || stats.google) && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {stats.onlineDays !== null && (
            <span className="inline-flex items-center gap-2 rounded-full border border-success-200 bg-success-50 px-3 py-1 text-sm font-medium text-success-700">
              <span className="h-2 w-2 rounded-full bg-success-500" aria-hidden="true" />
              {t("onlineSince", { count: stats.onlineDays })}
            </span>
          )}
          {stats.google && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ebebeb] bg-white px-3 py-1 text-sm font-medium text-charcoal-700">
              <svg className="h-3.5 w-3.5 text-star" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d={STAR_PATH} /></svg>
              {t("googleChip", { rating: formatDecimal(stats.google.rating, locale), count: stats.google.count })}
            </span>
          )}
        </div>
      )}

      {/* Period filter */}
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        {PERIODS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setPeriod(opt.value)}
            className={`text-sm px-4 py-1.5 rounded-full font-medium transition-colors border ${
              period === opt.value
                ? "bg-action text-white border-action"
                : "bg-white text-charcoal-600 border-[#ebebeb] hover:border-charcoal-300"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Stats grid */}
      <div className={`grid grid-cols-2 sm:grid-cols-3 gap-3 transition-opacity duration-200 ${loading ? "opacity-40 pointer-events-none" : "opacity-100"}`}>
        <StatCard
          label={t("views")}
          value={nf(stats?.views ?? 0)}
          sub={stats?.viewsPartial && period !== "all" ? t("viewsSince", { date: dateLabel(trackedSince) }) : t("viewsSub")}
          icon={<Icon d={ICONS.eye} />}
          gain={viewsGain !== null ? t("deltaUp", { count: nf(viewsGain) }) : null}
        />
        <StatCard
          label={t("contacts")}
          value={nf(stats?.contacts ?? 0)}
          sub={contactsSub}
          icon={<Icon d={ICONS.chat} />}
          gain={contactsGain !== null ? t("deltaUp", { count: nf(contactsGain) }) : null}
        />
        <StatCard
          label={t("conversionRate")}
          value={stats?.conversion != null ? formatPercent(stats.conversion, locale) : "—"}
          sub={stats?.conversion != null ? t("conversionRateSub") : t("conversionNeedMore")}
          icon={<Icon d={ICONS.trend} />}
          muted={stats?.conversion == null}
        />
        <StatCard
          label={t("responseRate")}
          value={stats?.responseRate != null ? `${stats.responseRate} %` : "—"}
          sub={t("responseRateSub")}
          icon={<Icon d={ICONS.check} />}
          badge={stats?.responseRate != null && stats.responseRate >= 90 ? t("responseExcellent") : null}
        />
        <StatCard
          label={t("speed")}
          value={formatResponseTime(stats?.avgResponseMs ?? null)}
          sub={t("speedSub")}
          icon={<Icon d={ICONS.clock} />}
        />

        {/* Reviews card : avis Kabanalouer, sinon la note Google, sinon une invitation */}
        <div className="bg-white rounded-2xl border border-[#ebebeb] p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-charcoal-400 tracking-wide">{t("reviewsLabel")}</span>
            <Icon d={ICONS.star} />
          </div>
          {stats?.avgRating != null ? (
            <>
              <div className="flex items-baseline gap-1.5 mb-1">
                <span className="text-2xl font-bold text-charcoal-800">{formatDecimal(stats.avgRating, locale)}</span>
                <span className="text-sm text-charcoal-400">/ 5</span>
              </div>
              <Stars rating={stats.avgRating} />
              <p className="text-xs text-charcoal-400">{t("reviewsCount", { count: stats.totalReviews })}</p>
            </>
          ) : stats?.google ? (
            <>
              <div className="flex items-baseline gap-1.5 mb-1">
                <span className="text-2xl font-bold text-charcoal-800">{formatDecimal(stats.google.rating, locale)}</span>
                <span className="text-sm text-charcoal-400">/ 5</span>
              </div>
              <Stars rating={stats.google.rating} />
              <p className="text-xs text-charcoal-400">{t("reviewsOnGoogle", { count: stats.google.count })}</p>
            </>
          ) : (
            <>
              <div className="text-2xl font-bold text-charcoal-300 mb-1">—</div>
              <p className="text-xs text-charcoal-400">{t("reviewsEmpty")}</p>
            </>
          )}
        </div>
      </div>

      {period !== "all" && stats?.viewsPartial && (
        <p className="mt-3 text-xs text-charcoal-400">{t("trackingNote", { date: dateLabel(trackedSince) })}</p>
      )}

      {/* Conseils : seulement ceux qui s'appliquent à ce chalet */}
      {showRespondTip && (
        <div className="mt-4 rounded-2xl border border-[#ebebeb] bg-charcoal-50 p-5">
          <p className="mb-2 text-sm font-semibold text-charcoal-800">{t("tipsTitle")}</p>
          <ul className="space-y-2 text-sm text-charcoal-600">
            <li>{t("tipRespond")}</li>
          </ul>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon,
  small = false,
  muted = false,
  gain = null,
  badge = null,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  small?: boolean;
  muted?: boolean;
  gain?: string | null;
  badge?: string | null;
}) {
  return (
    <div className="bg-white rounded-2xl border border-[#ebebeb] p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-charcoal-400 tracking-wide">{label}</span>
        {icon}
      </div>
      <div className={`font-bold mb-1 ${muted ? "text-charcoal-300" : "text-charcoal-800"} ${small ? "text-base leading-snug" : "text-2xl"}`}>
        {value}
      </div>
      {(gain || badge) && (
        <div className="mb-1 flex flex-wrap gap-1.5">
          {gain && <span className="rounded-full bg-success-50 px-2 py-0.5 text-xs font-semibold text-success-700">{gain}</span>}
          {badge && <span className="rounded-full bg-success-50 px-2 py-0.5 text-xs font-semibold text-success-700">{badge}</span>}
        </div>
      )}
      <p className="text-xs text-charcoal-400">{sub}</p>
    </div>
  );
}
