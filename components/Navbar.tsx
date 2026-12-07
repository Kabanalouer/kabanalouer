"use client";

import Link from "next/link";
import FeedbackModal from "@/components/FeedbackModal";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { localePath } from "@/lib/localePath";
import NavSearchBar from "./NavSearchBar";
import type { User } from "@supabase/supabase-js";
import { CountBadge, AvatarDot } from "@/components/CountBadge";
import { DEALS_PATH_EN, DEALS_PATH_FR } from "@/lib/promoLabel";

// Client Supabase chargé après l'affichage (import dynamique) : l'importer
// directement ajoutait ~240 Ko de JavaScript au chargement de chaque page.
type BrowserClient = ReturnType<typeof import("@/lib/supabase/client")["createClient"]>;

type Profile = {
  name: string;
  role: string;
  avatar_url: string | null;
};

// ── Logo ─────────────────────────────────────────────────────────────────────
function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center shrink-0">
      <img
        src="/logo-wordmark.svg"
        alt="Kabanalouer"
        width={238}
        height={50}
        className="h-[50px] w-auto pointer-events-none"
      />
    </Link>
  );
}

// ── Avatar ────────────────────────────────────────────────────────────────────
function Avatar({ profile, size = 32 }: { profile: Profile; size?: number }) {
  const initial = profile.name?.[0]?.toUpperCase() ?? "?";
  if (profile.avatar_url) {
    return (
      <Image
        src={profile.avatar_url}
        alt={profile.name}
        width={size}
        height={size}
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="rounded-full bg-charcoal-100 flex items-center justify-center text-charcoal-600 font-bold flex-shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initial}
    </div>
  );
}

// ── Dropdown link ─────────────────────────────────────────────────────────────
function DropdownLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="block px-4 py-3 md:py-2.5 text-sm text-charcoal-700 hover:bg-charcoal-50 transition-colors"
    >
      {children}
    </Link>
  );
}

// ── Hamburger icon ────────────────────────────────────────────────────────────
function IconMenu({ open }: { open: boolean }) {
  return open ? (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  ) : (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function Navbar() {
  const t = useTranslations("nav");
  const tf = useTranslations("footer");
  const locale = useLocale();
  const lp = (path: string) => localePath(path, locale);
  const supabaseRef = useRef<BrowserClient | null>(null);
  const getSupabase = async () => {
    if (!supabaseRef.current) {
      const { createClient } = await import("@/lib/supabase/client");
      supabaseRef.current = createClient();
    }
    return supabaseRef.current;
  };
  const pathname = usePathname();
  const strippedPathname = locale === "en" && pathname.startsWith("/en")
    ? (pathname.slice(3) || "/")
    : pathname;

  // Accueil : la recherche de l'en-tête (comme sur les autres pages) n'apparaît qu'au défilement, quand la recherche du hero
  // (repérée par data-hero-search) est sortie par le haut, sous l'en-tête de 80 px.
  const [heroSearchGone, setHeroSearchGone] = useState(false);
  const onHome = strippedPathname === "/";
  useEffect(() => {
    if (!onHome) {
      setHeroSearchGone(false);
      return;
    }
    const el = document.querySelector("[data-hero-search]");
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setHeroSearchGone(!entry.isIntersecting && entry.boundingClientRect.bottom < 80),
      { rootMargin: "-80px 0px 0px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [onHome]);

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unansweredReviewsCount, setUnansweredReviewsCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  // Liens thématiques du menu mobile, masqués tant que la page a trop peu de
  // chalets (voir lib/themeLinks.ts) — même règle que le pied de page.
  const [themeLinks, setThemeLinks] = useState({ regions: false, deals: false });
  const [voyageurMode, setVoyageurMode] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  // Nombre de messages non lus dans l'onglet du navigateur (« (2) Titre »), comme
  // Gmail. Next.js réécrit <title> à chaque navigation : on observe <head> et on
  // réapplique le préfixe (idempotent, donc pas de boucle).
  useEffect(() => {
    const PREFIX = /^\(\d+\+?\) /;
    const apply = () => {
      const base = document.title.replace(PREFIX, "");
      const next = unreadCount > 0 ? `(${unreadCount > 9 ? "9+" : unreadCount}) ${base}` : base;
      if (document.title !== next) document.title = next;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [unreadCount, pathname]);

  useEffect(() => {
    setVoyageurMode(localStorage.getItem("kbl_voyageur") === "1");
  }, []);

  useEffect(() => {
    if (strippedPathname.startsWith("/dashboard") || strippedPathname.startsWith("/messages")) {
      if (voyageurMode) {
        localStorage.removeItem("kbl_voyageur");
        document.cookie = "kbl_voyageur=; path=/; max-age=0";
        setVoyageurMode(false);
      }
    }
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const enterVoyageurMode = () => {
    localStorage.setItem("kbl_voyageur", "1");
    document.cookie = "kbl_voyageur=1; path=/; max-age=86400";
    window.location.href = lp("/");
  };

  const exitVoyageurMode = () => {
    localStorage.removeItem("kbl_voyageur");
    document.cookie = "kbl_voyageur=; path=/; max-age=0";
    window.location.href = lp("/dashboard/listings");
  };

  const loadProfile = async (userId: string) => {
    const supabase = await getSupabase();
    const { data } = await supabase
      .from("users")
      .select("name, role, avatar_url")
      .eq("id", userId)
      .single();
    if (data) setProfile(data as Profile);
  };

  // Comptes exécutés côté serveur via /api/nav/counts — les mêmes requêtes Supabase en HEAD
  // envoyées directement depuis le navigateur retournent systématiquement une erreur 503
  // (constaté en QA le 2026-07-10), donc on ne les fait plus depuis le client (voir la route API).
  const loadNavCounts = async () => {
    try {
      const res = await fetch("/api/nav/counts");
      if (!res.ok) return;
      const data = await res.json();
      setUnreadCount(data.unreadCount ?? 0);
      setUnansweredReviewsCount(data.unansweredReviewsCount ?? 0);
    } catch {
      // Échec silencieux : les badges restent à leur dernière valeur connue (0 par défaut)
    }
  };

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    getSupabase().then((supabase) => {
      if (cancelled) return;
      supabase.auth.getUser().then(({ data }) => {
        setUser(data.user);
        if (data.user) {
          loadProfile(data.user.id);
          loadNavCounts();
        }
      });

      const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
        const u = session?.user ?? null;
        setUser(u);
        if (u) { loadProfile(u.id); loadNavCounts(); }
        else { setProfile(null); setUnreadCount(0); }
      });
      unsubscribe = () => listener.subscription.unsubscribe();
    });

    return () => { cancelled = true; unsubscribe?.(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // user n'est renseigné qu'une fois le client chargé (effet ci-dessus).
    const supabase = supabaseRef.current;
    if (!user || !supabase) return;
    const channel = supabase
      .channel(`navbar-unread-${user.id}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "messages",
        filter: `receiver_id=eq.${user.id}`,
      }, () => loadNavCounts())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Seulement sur mobile : sur ordinateur, ces liens ne sont pas dans la barre.
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    fetch("/api/nav/theme-links")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setThemeLinks({ regions: !!data.regions, deals: !!data.deals });
      })
      .catch(() => {
        // Échec silencieux : les liens restent masqués
      });
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handle = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  const handleSignOut = async () => {
    const supabase = await getSupabase();
    await supabase.auth.signOut();
    window.location.href = lp("/");
  };

  const isHost = profile?.role === "host" || profile?.role === "admin";
  const isHome = strippedPathname === "/";
  // Recherche du centre de l'en-tête : toujours hors accueil ; sur l'accueil, seulement une fois la recherche du hero passée.
  const navSearch = !isHome ? <NavSearchBar /> : heroSearchGone ? <div className="nav-search-in"><NavSearchBar /></div> : null;

  // Shared nav wrapper classes
  const navWrap = "bg-white/85 backdrop-blur-[12px] border-b border-[#ebebeb] sticky top-0 z-50";
  const navInner = "px-6 xl:px-8";

  // ── HOST NAVBAR ──────────────────────────────────────────────────────────────
  if (isHost && !voyageurMode && user && profile) {
    const tabCls = (pathPrefix: string, exact = false) => {
      const active = exact ? strippedPathname === pathPrefix : strippedPathname.startsWith(pathPrefix);
      return [
        "flex items-center gap-2 px-3 lg:px-5 h-full text-sm lg:text-base font-semibold whitespace-nowrap transition-colors border-b-2",
        active
          ? "border-charcoal-800 text-charcoal-800"
          : "border-transparent text-charcoal-400 hover:text-charcoal-700 hover:border-charcoal-200",
      ].join(" ");
    };

    return (
      <nav className={navWrap}>
        <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
        <div className={`${navInner} h-20 flex items-stretch`}>

          {/* Logo — icône seule sur tablette (768-1023 px) : les 4 onglets n'entrent pas avec le logo complet */}
          <div className="flex items-center mr-4 lg:mr-8 shrink-0">
            <span className="md:hidden lg:flex"><Logo href={lp("/dashboard")} /></span>
            <Link href={lp("/dashboard")} className="hidden md:flex lg:hidden items-center shrink-0" aria-label="Kabanalouer">
              <img src="/logo-mark.svg" alt="" width={40} height={40} className="h-10 w-10 pointer-events-none" />
            </Link>
          </div>

          {/* Tabs — desktop only */}
          <div className="hidden md:flex flex-1 justify-center items-stretch">
            <Link href={lp("/dashboard")} className={tabCls("/dashboard", true)}>
              {t("dashboard")}
            </Link>
            <Link href={lp("/dashboard/listings")} className={tabCls("/dashboard/listings")}>
              {t("myListings")}
            </Link>
            <Link href={lp("/messages")} className={tabCls("/messages")}>
              {t("messages")}
              <CountBadge count={unreadCount} label={t("unreadMessages", { count: unreadCount })} />
            </Link>
            <Link href={lp("/dashboard/avis")} className={tabCls("/dashboard/avis")}>
              {t("myReviews")}
              <CountBadge count={unansweredReviewsCount} label={t("unansweredReviews", { count: unansweredReviewsCount })} />
            </Link>
          </div>

          {/* Right */}
          <div className="flex items-center gap-3 ml-auto">
            <button
              onClick={enterVoyageurMode}
              className="hidden sm:flex md:hidden lg:flex items-center border border-[#dddddd] rounded-full py-2.5 px-5 text-base font-medium text-charcoal-600 hover:shadow-sm hover:border-charcoal-300 transition-all"
            >
              {t("travelerMode")}
            </button>

            {/* Avatar pill — hamburger visible desktop seulement */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2.5 border border-[#dddddd] rounded-full py-1 pl-1 md:pl-3 pr-1 min-h-[44px] md:min-h-0 hover:shadow-md transition-all"
                aria-label={t("userMenu")}
              >
                <span className="hidden md:inline-flex"><IconMenu open={menuOpen} /></span>
                <span className="relative inline-flex">
                  <Avatar profile={profile} size={32} />
                  {/* Onglets masqués sur mobile : le point signale messages ou avis en attente */}
                  {unreadCount + unansweredReviewsCount > 0 && (
                    <AvatarDot className="md:hidden" label={t("newActivity")} />
                  )}
                </span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-lg border border-[#ebebeb] overflow-hidden z-50 py-1">
                  <div className="flex items-center gap-3 px-4 py-3 border-b border-[#ebebeb]">
                    <Avatar profile={profile} size={36} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-charcoal-800 truncate">{profile.name}</p>
                      <p className="text-xs text-primary font-medium">{t("roleProprio")}</p>
                    </div>
                  </div>
                  <div className="py-1">
                    <DropdownLink href={lp("/dashboard/profile")}>{t("myProfile")}</DropdownLink>
                    {/* « Mes factures » retiré : pas de modèle payant tant que les boosts ne sont pas lancés. À remettre avec les boosts : <DropdownLink href={lp("/dashboard/invoices")}>{t("myInvoices")}</DropdownLink> */}
                    <DropdownLink href={lp("/dashboard/listings/new")}>{t("createListing")}</DropdownLink>
                    <button
                      type="button"
                      onClick={() => { setMenuOpen(false); setFeedbackOpen(true); }}
                      className="w-full text-left px-4 py-3 md:py-2.5 text-sm text-charcoal-700 hover:bg-charcoal-50 transition-colors"
                    >
                      {t("feedback")}
                    </button>
                    <button
                      onClick={enterVoyageurMode}
                      className="w-full text-left px-4 py-3 md:py-2.5 text-sm text-primary hover:bg-charcoal-50 transition-colors"
                    >
                      {t("travelerMode")}
                    </button>
                  </div>
                  <div className="border-t border-[#ebebeb] py-1">
                    <button
                      onClick={handleSignOut}
                      className="w-full text-left px-4 py-3 md:py-2.5 text-sm text-charcoal-400 hover:bg-charcoal-50 transition-colors"
                    >
                      {t("signOut")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
    );
  }

  // ── CONNECTED TRAVELER NAVBAR ─────────────────────────────────────────────────
  if (user && profile) {
    return (
      <nav className={navWrap}>
        <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
        <div className={`${navInner} h-20 flex items-center`}>

          {/* Left */}
          <div className="flex items-center flex-1">
            <Logo href={lp("/")} />
          </div>

          {/* Center */}
          {navSearch}

          {/* Right */}
          <div className="flex items-center justify-end gap-3 flex-1">

            {isHost && voyageurMode && (
              <button
                onClick={exitVoyageurMode}
                className="hidden sm:flex md:hidden lg:flex items-center border border-primary text-primary rounded-full py-2.5 px-5 text-base font-medium hover:bg-primary/5 transition-all"
              >
                {t("ownerMode")}
              </button>
            )}

            {/* Avatar — hamburger visible desktop seulement, avatar seul sur mobile */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2.5 border border-[#dddddd] rounded-full py-1 pl-1 md:pl-3 pr-1 min-h-[44px] md:min-h-0 hover:shadow-md transition-all"
                aria-label={t("userMenu")}
              >
                <span className="hidden md:inline-flex"><IconMenu open={menuOpen} /></span>
                <span className="relative inline-flex">
                  <Avatar profile={profile} size={32} />
                  {unreadCount > 0 && <AvatarDot label={t("unreadMessages", { count: unreadCount })} />}
                </span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-lg border border-[#ebebeb] overflow-hidden z-50 py-1">
                  <div className="flex items-center gap-3 px-4 py-3 border-b border-[#ebebeb]">
                    <Avatar profile={profile} size={36} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-charcoal-800 truncate">{profile.name}</p>
                      <p className="text-xs text-charcoal-400 font-medium">{t("roleVoyageur")}</p>
                    </div>
                  </div>
                  <div className="py-1">
                    <DropdownLink href={lp("/dashboard/profile")}>{t("myProfile")}</DropdownLink>
                    {!profile.avatar_url && (
                      <Link
                        href={lp("/dashboard/profile")}
                        className="flex items-center gap-2 px-4 py-3 md:py-2.5 text-sm text-charcoal-700 hover:bg-charcoal-50 transition-colors"
                      >
                        <svg className="w-4 h-4 text-charcoal-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
                        </svg>
                        {t("addPhoto")}
                      </Link>
                    )}
                    <DropdownLink href={lp("/favoris")}>{t("myFavorites")}</DropdownLink>
                    <Link
                      href={lp("/messages")}
                      className="flex items-center justify-between px-4 py-3 md:py-2.5 text-sm text-charcoal-700 hover:bg-charcoal-50 transition-colors"
                    >
                      {t("messages")}
                      <CountBadge count={unreadCount} label={t("unreadMessages", { count: unreadCount })} />
                    </Link>
                    <DropdownLink href={lp("/devenir-hote")}>{t("registerCabin")}</DropdownLink>
                    <button
                      type="button"
                      onClick={() => { setMenuOpen(false); setFeedbackOpen(true); }}
                      className="w-full text-left px-4 py-3 md:py-2.5 text-sm text-charcoal-700 hover:bg-charcoal-50 transition-colors"
                    >
                      {t("feedback")}
                    </button>
                    {isHost && voyageurMode && (
                      <button
                        onClick={exitVoyageurMode}
                        className="w-full text-left px-4 py-3 md:py-2.5 text-sm text-primary hover:bg-charcoal-50 transition-colors"
                      >
                        {t("ownerMode")}
                      </button>
                    )}
                  </div>
                  <div className="border-t border-[#ebebeb] py-1">
                    <button
                      onClick={handleSignOut}
                      className="w-full text-left px-4 py-3 md:py-2.5 text-sm text-charcoal-400 hover:bg-charcoal-50 transition-colors"
                    >
                      {t("signOut")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
    );
  }

  // ── PUBLIC NAVBAR ─────────────────────────────────────────────────────────────
  return (
    <nav className={navWrap}>
      <div className={navInner}>
        <div className="flex items-center h-20">

          {/* Left */}
          <div className="flex items-center flex-1">
            <Logo href={lp("/")} />
          </div>

          {/* Center */}
          {navSearch}

          {/* Desktop right */}
          <div className="hidden md:flex items-center justify-end gap-1.5 flex-1">
            <Link
              href={lp("/login")}
              className="whitespace-nowrap px-3 lg:px-2.5 xl:px-3 py-2.5 text-base font-medium text-charcoal-700 hover:text-primary transition-colors"
            >
              {t("login")}
            </Link>
            <Link
              href={lp("/signup")}
              className="whitespace-nowrap bg-inverse text-white text-base px-6 lg:px-[21px] xl:px-6 py-3 rounded-[var(--radius-pill)] hover:bg-night-700 transition-colors font-semibold"
            >
              {t("createAccount")}
            </Link>
          </div>

          {/* Mobile right */}
          <div className="md:hidden flex items-center justify-end gap-1 flex-1">
            <button
              type="button"
              className="w-11 h-11 -mr-1 inline-flex items-center justify-center text-charcoal-500 hover:text-charcoal-800 transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={t("menu")}
              aria-expanded={mobileOpen}
            >
              <IconMenu open={mobileOpen} />
            </button>
          </div>
        </div>

        {/* Mobile menu — liens de navigation (mêmes libellés que le pied de page) puis les 2 CTA */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#ebebeb] px-4 py-4 flex flex-col gap-3 pb-5">
            <div className="flex flex-col border-b border-[#ebebeb] pb-3">
              <MobileLink href={lp("/chalets")}>{tf("travelers.browse")}</MobileLink>
              {themeLinks.regions && <MobileLink href={lp("/regions")}>{tf("travelers.regions")}</MobileLink>}
              {themeLinks.deals && <MobileLink href={locale === "en" ? DEALS_PATH_EN : DEALS_PATH_FR}>{tf("travelers.deals")}</MobileLink>}
              <MobileLink href={lp("/devenir-hote")}>{tf("owners.listCabin")}</MobileLink>
              <MobileLink href={lp("/comment-ca-marche")}>{tf("travelers.howItWorks")}</MobileLink>
            </div>
            <Link
              href={lp("/login")}
              className="flex items-center min-h-[44px] text-sm font-medium text-charcoal-700 px-3 py-3 rounded-xl hover:bg-charcoal-50 transition-colors"
            >
              {t("login")}
            </Link>
            <Link
              href={lp("/signup")}
              className="flex items-center justify-center min-h-[44px] bg-inverse text-white py-3 rounded-[var(--radius-pill)] font-semibold text-sm"
            >
              {t("createAccount")}
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}

// ── Shared nav link helpers ───────────────────────────────────────────────────
function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="px-4 py-2.5 text-base font-medium text-charcoal-700 hover:bg-charcoal-50 rounded-full transition-colors"
    >
      {children}
    </Link>
  );
}

function MobileLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="flex items-center min-h-[44px] px-3 py-3 text-sm font-medium text-charcoal-700 rounded-xl hover:bg-charcoal-50 transition-colors"
    >
      {children}
    </Link>
  );
}
