"use client";

import { trackEvent } from "@/lib/analytics";
import { Suspense, useRef, useState } from "react";
import { safeNextPath } from "@/lib/safeNextPath";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useTranslations, useLocale } from "next-intl";
import { FollowUsBlock } from "@/components/SocialLinks";
import { localePath } from "@/lib/localePath";
import TurnstileWidget, { type TurnstileWidgetHandle } from "@/components/TurnstileWidget";
import { TEXT_LINK_CLASSNAME } from "@/lib/textLinkClassName";

const TURNSTILE_SITE_KEY = "0x4AAAAAADun6nA4SV0GHTM6";

type Role = "traveler" | "host";

function SignupForm() {
  const t = useTranslations("auth.signup");
  const locale = useLocale();
  const searchParams = useSearchParams();
  const defaultHome = localePath("/", locale);
  const next = safeNextPath(searchParams.get("next"), defaultHome);
  const roleParam = searchParams.get("role") === "host" ? "host" : null;
  // Arrivé par « Revendiquer mon annonce » : compte proprio imposé, avec une explication claire
  const claiming = roleParam === "host" && /^\/(en\/)?(revendiquer|claim)(\/|$)/.test(next);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<Role>(roleParam ?? "traveler");
  const [error, setError] = useState("");
  const [accountExists, setAccountExists] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const supabase = createClient();
  // Arrivé par « Inscrire mon chalet » (?role=host), `next` mène à la
  // création d'annonce : un visiteur qui choisit finalement la carte
  // Voyageur retourne plutôt à l'accueil.
  const effectiveNext = roleParam === "host" && role === "traveler" ? defaultHome : next;

  // Retour après Google ou après le lien de confirmation par courriel.
  const callbackUrl = () => {
    const params = new URLSearchParams();
    if (effectiveNext !== defaultHome) params.set("next", effectiveNext);
    if (locale !== "fr") params.set("locale", locale);
    // queryParams go to Google's OAuth endpoint and are never returned — pass role in the callback URL instead
    if (role === "host") params.set("role", "host");
    const qs = params.toString();
    return `${window.location.origin}/auth/callback${qs ? `?${qs}` : ""}`;
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!turnstileToken) return;
    setLoading(true);
    setError("");
    setAccountExists(false);
    // Token is single-use — clear before request so widget re-challenges on error
    const token = turnstileToken;
    setTurnstileToken(null);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        captchaToken: token,
        data: {
          first_name: firstName,
          last_name: lastName,
          name: `${firstName} ${lastName}`,
          role,
          preferred_language: locale,
        },
        // Le lien de confirmation passe par /auth/callback, comme Google : la
        // route échange le ?code=, envoie le courriel de bienvenue voyageur et
        // redirige vers `next` (ex. création d'annonce avec le lien Airbnb
        // prérempli), sinon le tableau de bord d'un proprio ou l'accueil.
        emailRedirectTo: callbackUrl(),
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
      // The widget's "Success" state doesn't know its token was just consumed —
      // force a fresh challenge so the button can become clickable again.
      turnstileRef.current?.reset();
      return;
    }
    // Supabase renvoie un user "fantôme" sans erreur quand l'email existe déjà
    // et est confirmé (comportement voulu pour ne pas révéler qui a un compte).
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setAccountExists(true);
      setLoading(false);
      turnstileRef.current?.reset();
      return;
    }
    trackEvent("sign_up", { method: "courriel", role });
    setSuccess(true);
  };

  const handleGoogleSignup = async () => {
    trackEvent("sign_up_start", { method: "google", role });
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
  };

  const loginHref = `${localePath("/login", locale)}${effectiveNext !== defaultHome ? `?next=${encodeURIComponent(effectiveNext)}` : ""}`;

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-charcoal-50 px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-[#ebebeb] p-8 w-full max-w-md text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-charcoal-800 mb-3">{t("checkEmailTitle")}</h2>
          <p className="text-charcoal-500 text-base leading-relaxed">
            {t.rich("checkEmailDesc", {
              email,
              strong: (chunks) => (
                <strong className="text-charcoal-800">{chunks}</strong>
              ),
            })}
          </p>
          {effectiveNext.includes("/dashboard/listings/new") && (
            <p className="mt-3 text-charcoal-500 text-base leading-relaxed">{t("checkEmailNextListing")}</p>
          )}
          {role === "host" && <FollowUsBlock className="mt-6" />}
          {/^\/(chalets|en\/cabins)\//.test(effectiveNext) ? (
            <Link href={effectiveNext} className={`mt-6 inline-block text-sm ${TEXT_LINK_CLASSNAME}`}>
              {t("backToListing")}
            </Link>
          ) : (
            <Link href={defaultHome} className={`mt-6 inline-block text-sm ${TEXT_LINK_CLASSNAME}`}>
              {t("backToHome")}
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-charcoal-50 py-12 px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-[#ebebeb] p-8 w-full max-w-md">
        <Link href={defaultHome} className="flex items-center justify-center mb-8" aria-label="Kabanalouer">
          <img
            src="/logo-wordmark.svg"
            alt="Kabanalouer"
            className="pointer-events-none"
            style={{ height: 60, width: "auto" }}
          />
        </Link>

        <h1 className="text-2xl font-bold text-charcoal-800 mb-1">{t("title")}</h1>
        <p className="text-charcoal-500 text-base mb-6">
          {role === "host" ? t("subtitleHost") : t("subtitleDefault")}
        </p>
        {claiming && (
          <p className="mb-6 rounded-xl bg-[#f5f6ec] p-4 text-base text-charcoal-700" role="note">
            {/^\/(en\/)?(revendiquer|claim)\/verification/.test(next) ? t("claimBanner") : t("claimBannerLink")}
          </p>
        )}

        {/* Choix du rôle — toujours visible ; Proprio présélectionné quand on
            arrive par « Inscrire mon chalet » (?role=host). */}
        {!claiming && (<div className="mb-6 mt-6">
          <p className="text-sm font-medium text-charcoal-700 mb-3">{t("iAm")}</p>
          <div className="grid grid-cols-2 gap-3">
            <RoleButton
              selected={role === "traveler"}
              onClick={() => setRole("traveler")}
              icon={<LuggageIcon />}
              title={t("travelerTitle")}
              subtitle={t("travelerSubtitle")}
            />
            <RoleButton
              selected={role === "host"}
              onClick={() => setRole("host")}
              icon={<HomeIcon />}
              title={t("ownerTitle")}
              subtitle={t("ownerSubtitle")}
            />
          </div>
        </div>)}

        {/* Google */}
        <button
          onClick={handleGoogleSignup}
          className="w-full flex items-center justify-center gap-3 border border-[#ebebeb] rounded-full py-3 px-4 hover:bg-charcoal-50 transition-colors mb-6 font-medium text-charcoal-700 text-sm"
        >
          <GoogleIcon />
          {t("continueGoogle")}
        </button>

        <Divider label={t("or")} />

        <form onSubmit={handleSignup} className="space-y-4">
          {(error || accountExists) && (
            <div className="bg-error-50 text-error-600 rounded-xl p-3 text-sm">
              {accountExists ? (
                <>
                  {t("accountExists")}{" "}
                  <Link href={loginHref} className="font-semibold underline">
                    {t("accountExistsLoginLink")}
                  </Link>
                </>
              ) : (
                error
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("firstNameLabel")}</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                autoComplete="given-name"
                enterKeyHint="next"
                className="w-full border border-[#ebebeb] rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
                placeholder={t("firstNamePlaceholder")}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("lastNameLabel")}</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                autoComplete="family-name"
                enterKeyHint="next"
                className="w-full border border-[#ebebeb] rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
                placeholder={t("lastNamePlaceholder")}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("emailLabel")}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              className="w-full border border-[#ebebeb] rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
              placeholder={t("emailPlaceholder")}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("passwordLabel")}</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                enterKeyHint="go"
                className="w-full border border-[#ebebeb] rounded-xl px-4 py-3 pr-11 text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
                placeholder={t("passwordPlaceholder")}
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3.5 text-charcoal-400 hover:text-charcoal-600 transition-colors"
                aria-label={showPassword ? t("hidePassword") : t("showPassword")}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </div>

          <TurnstileWidget
            ref={turnstileRef}
            sitekey={TURNSTILE_SITE_KEY}
            onSuccess={(token) => setTurnstileToken(token)}
            onReset={() => setTurnstileToken(null)}
          />

          <button
            type="submit"
            disabled={loading || !turnstileToken}
            className="w-full bg-action text-white py-3 rounded-full font-semibold hover:bg-action-hover transition-colors disabled:opacity-50 text-sm"
          >
            {loading ? t("submitting") : t("submit")}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-charcoal-500">
          {t("alreadyAccount")}{" "}
          <Link href={loginHref} className={TEXT_LINK_CLASSNAME}>
            {t("loginLink")}
          </Link>
        </p>
        <p className="mt-3 text-center text-xs text-charcoal-400">
          {t("termsNote")}{" "}
          <Link href={localePath("/conditions", locale)} className="underline hover:text-charcoal-600">
            {t("termsLink")}
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

export default function SignupClient() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}

function RoleButton({ selected, onClick, icon, title, subtitle }: {
  selected: boolean; onClick: () => void; icon: React.ReactNode; title: string; subtitle: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-2 rounded-xl p-4 text-left transition-all ${
        selected ? "border-primary bg-primary/5" : "border-[#ebebeb] hover:border-charcoal-300"
      }`}
    >
      <div className="mb-3">{icon}</div>
      <div className="font-semibold text-charcoal-800 text-base">{title}</div>
      <div className="text-sm text-charcoal-500 mt-0.5">{subtitle}</div>
    </button>
  );
}

function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-4 mb-6">
      <div className="flex-1 h-px bg-charcoal-200" />
      <span className="text-xs text-charcoal-400">{label}</span>
      <div className="flex-1 h-px bg-charcoal-200" />
    </div>
  );
}

function LuggageIcon() {
  return (
    <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zm-9-2V3m2 2V3m-2 0h2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12c1.292 4.338 5.31 7.5 10.066 7.5.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  );
}
