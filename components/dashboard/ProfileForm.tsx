"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { TEXT_LINK_CLASSNAME } from "@/lib/textLinkClassName";
import { useAutosave } from "@/lib/useAutosave";
import AutoTextarea from "@/components/AutoTextarea";
import { normalizePhone } from "@/lib/phone";
import { normalizeWebsiteUrl, WEBSITE_URL_MAX_LENGTH } from "@/lib/url";
import LinkInTextWarning from "@/components/dashboard/LinkInTextWarning";
import { trackEvent } from "@/lib/analytics";
import TurnstileWidget, { type TurnstileWidgetHandle } from "@/components/TurnstileWidget";

// Même clé de site Cloudflare Turnstile que la connexion et l'inscription (la protection anti-robots de Supabase est active)
const TURNSTILE_SITE_KEY = "0x4AAAAAADun6nA4SV0GHTM6";

const inputCls =
  "w-full border border-[#ebebeb] rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition";

function SaveButton({ saving, saved, onClick, tSave, tSaving, tSaved }: {
  saving: boolean;
  saved: boolean;
  onClick: () => void;
  tSave: string;
  tSaving: string;
  tSaved: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saving}
      className="bg-action text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-action-hover transition-colors disabled:opacity-50"
    >
      {saving ? tSaving : saved ? tSaved : tSave}
    </button>
  );
}

function Toggle({ checked, onChange, label, description }: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex items-start justify-between gap-4 cursor-pointer group">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-charcoal-800">{label}</p>
        {description && <p className="text-xs text-charcoal-400 mt-0.5">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={[
          "relative w-11 h-6 rounded-full transition-colors shrink-0 mt-0.5",
          checked ? "bg-primary" : "bg-charcoal-200",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-5" : "translate-x-0",
          ].join(" ")}
        />
      </button>
    </label>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-[#ebebeb] p-6 space-y-5">
      <div>
        <h2 className="text-heading-2 font-semibold text-charcoal-800">{title}</h2>
        {description && <p className="text-base text-charcoal-400 mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  );
}

function ErrorMsg({ msg }: { msg: string }) {
  return msg ? <p className="text-sm text-error-500">{msg}</p> : null;
}

function LangButton({ selected, onClick, disabled, label }: {
  selected: boolean; onClick: () => void; disabled: boolean; label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || selected}
      className={[
        "flex-1 border-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all disabled:cursor-default",
        selected ? "border-primary bg-primary/5 text-charcoal-800" : "border-[#ebebeb] text-charcoal-600 hover:border-charcoal-300",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ) : (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  );
}

// Champ de mot de passe NON contrôlé : la valeur est lue dans le champ lui-même quand on clique (FormData), pas dans un état React.
// Un gestionnaire de mots de passe qui remplit le champ sans déclencher d'événement laissait l'état vide, et le site répondait
// « au moins 8 caractères » devant un mot de passe de 14 (retour d'utilisateur n° 15, 2026-11-28).
function PasswordInput({
  id,
  name,
  autoComplete,
  showLabel,
  hideLabel,
  onCount,
  describedBy,
  invalid,
}: {
  id: string;
  name: string;
  autoComplete?: string;
  showLabel: string;
  hideLabel: string;
  onCount?: (n: number) => void;
  describedBy?: string;
  invalid?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={show ? "text" : "password"}
        onInput={onCount ? (e) => onCount((e.target as HTMLInputElement).value.length) : undefined}
        autoComplete={autoComplete}
        autoCapitalize="off"
        spellCheck={false}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="w-full border border-[#ebebeb] rounded-xl px-4 py-2.5 pr-10 text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute inset-y-0 right-3 flex items-center text-charcoal-400 hover:text-charcoal-600 transition-colors"
        tabIndex={-1}
        aria-label={show ? hideLabel : showLabel}
      >
        <EyeIcon open={show} />
      </button>
    </div>
  );
}

export default function ProfileForm({
  userId,
  email,
  initialName,
  initialAvatarUrl,
  initialPhone,
  initialNotifyEmail,
  initialNotifySms,
  role,
  initialBio,
  initialBioEn,
  initialPreferredLanguage,
  initialCompanyName,
  initialWebsiteUrl,
}: {
  userId: string;
  email: string;
  initialName: string;
  initialAvatarUrl: string | null;
  initialPhone: string;
  initialNotifyEmail: boolean;
  initialNotifySms: boolean;
  role: string;
  initialBio: string;
  initialBioEn: string;
  initialPreferredLanguage: "fr" | "en";
  initialCompanyName: string;
  initialWebsiteUrl: string;
}) {
  const supabase = createClient();
  const t = useTranslations("profile");
  const tc = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();

  // ── Personal info ────────────────────────────────────────────────────────────
  const nameParts = initialName.trim().split(/\s+/);
  const [firstName, setFirstName] = useState(nameParts[0] ?? "");
  const [lastName, setLastName] = useState(nameParts.slice(1).join(" "));
  const [companyName, setCompanyName] = useState(initialCompanyName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [infoSaving, setInfoSaving] = useState(false);
  const [infoSaved, setInfoSaved] = useState(false);
  const [infoError, setInfoError] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState(initialWebsiteUrl);
  const [websiteError, setWebsiteError] = useState("");
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const uploadAvatar = async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    if (file.size > 5 * 1024 * 1024) { setInfoError(t("errorImageSize")); return; }
    setAvatarUploading(true);
    setInfoError("");
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${userId}/avatar.${ext}`;
    const { data, error } = await supabase.storage
      .from("avatars")
      .upload(path, file, { cacheControl: "3600", upsert: true });
    if (error) {
      console.error("[avatar upload]", error);
      setInfoError(t("errorUpload", { message: error.message }));
      setAvatarUploading(false);
      return;
    }
    const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(data.path);
    const newUrl = `${urlData.publicUrl}?t=${Date.now()}`;
    await supabase.from("users").update({ avatar_url: urlData.publicUrl }).eq("id", userId);
    setAvatarUrl(newUrl);
    setAvatarUploading(false);
    // Le layout du dashboard (bandeau "compléter votre profil") lit avatar_url
    // côté serveur — sans ce refresh, il resterait affiché avec les données
    // périmées de la navigation initiale jusqu'au prochain rechargement complet.
    router.refresh();
  };

  const deleteAvatar = async () => {
    if (!avatarUrl) return;
    const cleanUrl = avatarUrl.split("?")[0];
    const path = cleanUrl.split("/avatars/")[1];
    if (path) await supabase.storage.from("avatars").remove([path]);
    await supabase.from("users").update({ avatar_url: null }).eq("id", userId);
    setAvatarUrl(null);
    router.refresh();
  };

  const isHostRole = role === "host" || role === "admin";

  const saveInfo = async () => {
    setInfoSaving(true);
    setInfoError("");
    const name = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
    const { error } = await supabase
      .from("users")
      .update({ name, company_name: companyName.trim() || null })
      .eq("id", userId);
    if (error) {
      setInfoSaving(false);
      setInfoError(t("errorSaving"));
      return;
    }

    // Site web (proprios seulement) : validé ici pour un message immédiat, puis
    // revalidé par le serveur (/api/profile/website) qui écrit la valeur.
    let websiteOk = true;
    if (isHostRole) {
      const parsed = normalizeWebsiteUrl(websiteUrl);
      if (!parsed.ok) {
        setWebsiteError(t("websiteError"));
        websiteOk = false;
      } else {
        setWebsiteError("");
        const res = await fetch("/api/profile/website", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ website_url: parsed.value }),
        });
        if (!res.ok) {
          setWebsiteError(res.status === 400 ? t("websiteError") : t("errorSaving"));
          websiteOk = false;
        } else {
          router.refresh();
        }
      }
    }

    setInfoSaving(false);
    if (websiteOk) { setInfoSaved(true); setTimeout(() => setInfoSaved(false), 2500); }
  };

  const infoAutosaveTrigger = JSON.stringify([firstName, lastName, companyName, websiteUrl]);
  const { pending: infoAutosavePending } = useAutosave(
    "info",
    infoAutosaveTrigger,
    () => { void saveInfo(); }
  );

  // ── Bio ──────────────────────────────────────────────────────────────────────
  const [bio, setBio] = useState(initialBio);
  const [bioEn, setBioEn] = useState(initialBioEn);
  const [bioSaving, setBioSaving] = useState(false);
  const [bioSaved, setBioSaved] = useState(false);
  const [bioError, setBioError] = useState("");
  const [bioGenerating, setBioGenerating] = useState(false);

  // Les traductions ne sont plus saisies : vidées à chaque modification pour
  // que le cron translate-listings (bio_en IS NULL) détecte la langue et
  // retraduise. bioChanged couvre aussi bio_fr, qui n'est pas dans l'état.
  const bioChanged = useRef(false);
  const editBio = (value: string) => {
    setBio(value);
    setBioEn("");
    bioChanged.current = true;
  };

  const saveBio = async () => {
    setBioSaving(true);
    setBioError("");
    const { error } = await supabase.from("users").update({
      bio: bio.trim() || null,
      bio_en: bioEn.trim() || null,
      ...(bioChanged.current ? { bio_fr: null } : {}),
    }).eq("id", userId);
    if (!error) bioChanged.current = false;
    setBioSaving(false);
    if (error) setBioError(t("errorSaving"));
    else {
      setBioSaved(true);
      setTimeout(() => setBioSaved(false), 2500);
      router.refresh();
    }
  };

  // Sauvegarde automatique ~1,75 s après la dernière frappe — réutilise
  // saveBio() tel quel (même écriture Supabase, même validation), même
  // mécanisme que EditListingForm.tsx. Une seule "section" ici (pas d'onglets
  // à changer comme dans le formulaire d'annonce), donc une clé constante.
  const bioAutosaveTrigger = JSON.stringify([bio, bioEn]);
  const { pending: bioAutosavePending } = useAutosave(
    "bio",
    bioAutosaveTrigger,
    () => { void saveBio(); }
  );

  const generateBio = async () => {
    setBioGenerating(true);
    setBioError("");
    try {
      const res = await fetch("/api/ai/generate-bio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName: firstName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t("errorBioGeneration"));
      setBio(data.bio.slice(0, 300));
      setBioEn(data.bioEn ? (data.bioEn as string).slice(0, 300) : "");
      bioChanged.current = true;
    } catch (e) {
      setBioError(e instanceof Error ? e.message : t("errorBioGeneration"));
    } finally {
      setBioGenerating(false);
    }
  };

  // ── Contact ──────────────────────────────────────────────────────────────────
  const [phone, setPhone] = useState(initialPhone);
  const [contactSaving, setContactSaving] = useState(false);
  const [contactSaved, setContactSaved] = useState(false);
  const [contactError, setContactError] = useState("");

  const saveContact = async () => {
    setContactError("");
    const normalized = phone.trim() ? normalizePhone(phone) : null;
    if (phone.trim() && !normalized) {
      setContactError(t("phoneInvalid"));
      return;
    }
    setContactSaving(true);
    const { error } = await supabase.from("users").update({ phone: normalized }).eq("id", userId);
    setContactSaving(false);
    if (error) setContactError(t("errorSaving"));
    else { setContactSaved(true); setTimeout(() => setContactSaved(false), 2500); }
  };

  const { pending: contactAutosavePending } = useAutosave(
    "contact",
    phone,
    () => { void saveContact(); }
  );

  // ── Langue ───────────────────────────────────────────────────────────────────
  const [preferredLanguage, setPreferredLanguage] = useState<"fr" | "en">(initialPreferredLanguage);
  const [langSaving, setLangSaving] = useState(false);
  const [langError, setLangError] = useState("");

  const changeLanguage = async (lang: "fr" | "en") => {
    if (lang === preferredLanguage || langSaving) return;
    setLangSaving(true);
    setLangError("");
    const [{ error: authError }, { error: dbError }] = await Promise.all([
      supabase.auth.updateUser({ data: { preferred_language: lang } }),
      supabase.from("users").update({ preferred_language: lang }).eq("id", userId),
    ]);
    if (authError || dbError) {
      setLangError(t("errorLanguage"));
      setLangSaving(false);
      return;
    }
    setPreferredLanguage(lang);
    const isEn = pathname.startsWith("/en");
    const basePath = isEn ? pathname.slice(3) || "/" : pathname;
    router.push(lang === "en" ? `/en${basePath}` : basePath);
  };

  // ── Security ─────────────────────────────────────────────────────────────────
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdSaved, setPwdSaved] = useState(false);
  // Une erreur par champ, affichée sous le champ concerné (current | next | confirm | form)
  const [pwdErrors, setPwdErrors] = useState<Partial<Record<"current" | "next" | "confirm" | "form", string>>>({});
  const [newPwdLength, setNewPwdLength] = useState(0);
  const pwdFormRef = useRef<HTMLFormElement>(null);
  // Vérifier le mot de passe actuel appelle signInWithPassword : Supabase exige alors un jeton Turnstile (sans lui : captcha_failed,
  // et le changement de mot de passe échouait pour tout le monde, même avec le bon mot de passe actuel).
  const [pwdCaptcha, setPwdCaptcha] = useState<string | null>(null);
  const pwdCaptchaRef = useRef<TurnstileWidgetHandle>(null);

  // Messages clairs à partir du code d'erreur de Supabase (jamais le texte anglais brut) : ce qui cloche, et quoi faire
  const passwordUpdateMessage = (error: { code?: string; message?: string }, reasons?: string[]): string => {
    const code = error.code ?? "";
    const text = error.message ?? "";
    if (code === "same_password" || /different from the old/i.test(text)) return t("errorSamePassword");
    if (code === "weak_password" || /password should|weak/i.test(text)) {
      if (reasons?.includes("pwned") || /known to be weak|easy to guess|pwned/i.test(text)) return t("errorPasswordPwned");
      const min = text.match(/at least (\d+) characters/i)?.[1];
      if (min) return t("errorPasswordTooShortServer", { min });
      return t("errorPasswordRules");
    }
    if (code === "over_request_rate_limit" || /rate limit/i.test(text)) return t("errorPasswordRate");
    return t("errorPasswordGeneric");
  };

  const changePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Valeurs lues dans les champs eux-mêmes : fiable même si un gestionnaire de mots de passe a rempli sans événement
    const fd = new FormData(e.currentTarget);
    const current = String(fd.get("current_password") ?? "");
    const next = String(fd.get("new_password") ?? "");
    const confirm = String(fd.get("confirm_password") ?? "");
    setPwdSaved(false);

    const errors: typeof pwdErrors = {};
    if (!current) errors.current = t("errorEnterCurrentPassword");
    if (!next) errors.next = t("errorEnterNewPassword");
    else if (next.length < 8) errors.next = t("errorPasswordLength", { count: next.length });
    else if (next === current) errors.next = t("errorSamePassword");
    if (!confirm) errors.confirm = t("errorEnterConfirm");
    else if (next && confirm !== next) errors.confirm = t("errorPasswordMismatch");
    setPwdErrors(errors);
    if (Object.keys(errors).length > 0) {
      trackEvent("password_change_error", { error_type: errors.next ? "new_password" : errors.confirm ? "confirm" : "current_empty" });
      return;
    }

    if (!pwdCaptcha) {
      setPwdErrors({ form: t("errorPasswordCaptcha") });
      return;
    }
    setPwdSaving(true);
    // Jeton à usage unique : on le retire avant l'appel, le widget en redemande un nouveau ensuite
    const captchaToken = pwdCaptcha;
    setPwdCaptcha(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password: current, options: { captchaToken } });
    pwdCaptchaRef.current?.reset();
    if (signInError) {
      setPwdSaving(false);
      const wrong = signInError.code === "invalid_credentials" || /invalid login/i.test(signInError.message);
      trackEvent("password_change_error", { error_type: wrong ? "current_wrong" : "verify_failed" });
      setPwdErrors(wrong ? { current: t("errorCurrentPasswordWrong") } : { form: t("errorPasswordVerify") });
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: next });
    setPwdSaving(false);
    if (error) {
      const reasons = (error as { reasons?: string[] }).reasons;
      trackEvent("password_change_error", { error_type: (error as { code?: string }).code ?? "update_failed" });
      setPwdErrors({ form: passwordUpdateMessage(error as { code?: string; message?: string }, reasons) });
      return;
    }
    setPwdSaved(true);
    pwdFormRef.current?.reset();
    pwdCaptchaRef.current?.reset();
    setNewPwdLength(0);
    trackEvent("password_change_success");
    setTimeout(() => setPwdSaved(false), 2500);
  };

  // ── Changement d'adresse courriel ────────────────────────────────────────────
  // Deux étapes : un lien est envoyé à la nouvelle adresse (/api/profile/change-email),
  // puis le clic sur « Confirmer » depuis ce lien (#email_token=) change l'adresse
  // (/api/profile/confirm-email). L'adresse ne change qu'à cette 2ᵉ étape.
  const [emailEditing, setEmailEditing] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailSentTo, setEmailSentTo] = useState("");
  const [emailChangeError, setEmailChangeError] = useState("");
  const [emailToken, setEmailToken] = useState("");
  const [emailChanged, setEmailChanged] = useState("");
  const shownEmail = emailChanged || email;

  useEffect(() => {
    // Le jeton est dans le fragment (#email_token=…) : il n'est jamais envoyé au serveur ni aux
    // statistiques. On le retire de l'adresse dès qu'il est lu.
    const token = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("email_token");
    if (!token) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    const id = requestAnimationFrame(() => setEmailToken(token));
    return () => cancelAnimationFrame(id);
  }, []);

  const requestEmailChange = async () => {
    setEmailBusy(true);
    setEmailChangeError("");
    try {
      const res = await fetch("/api/profile/change-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newEmail }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setEmailChangeError(data.error ?? t("emailChangeError"));
        return;
      }
      setEmailSentTo(newEmail.trim().toLowerCase());
      setEmailEditing(false);
      setNewEmail("");
    } catch {
      setEmailChangeError(t("emailChangeError"));
    } finally {
      setEmailBusy(false);
    }
  };

  const confirmEmailChange = async () => {
    setEmailBusy(true);
    setEmailChangeError("");
    try {
      const res = await fetch("/api/profile/confirm-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: emailToken }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; email?: string };
      if (!res.ok || !data.email) {
        setEmailChangeError(data.error ?? t("emailChangeError"));
        return;
      }
      setEmailChanged(data.email);
      setEmailToken("");
      await supabase.auth.refreshSession();
      router.refresh();
    } catch {
      setEmailChangeError(t("emailChangeError"));
    } finally {
      setEmailBusy(false);
    }
  };

  // ── Notifications ────────────────────────────────────────────────────────────
  // Canaux de notification des nouveaux messages et demandes de prix, lus
  // par le cron new-message-notifications. Texto affiché désactivé tant
  // qu'aucun numéro n'est enregistré (rien ne part sans numéro).
  const [notifyEmail, setNotifyEmail] = useState(initialNotifyEmail);
  const [notifySms, setNotifySms] = useState(initialNotifySms && !!initialPhone.trim());
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifSaved, setNotifSaved] = useState(false);
  const [notifError, setNotifError] = useState("");

  // Arrivée par un lien « Ajouter mon numéro » (#phone : bandeau messagerie,
  // courriel d'accueil) : texto activé d'emblée pour afficher le champ.
  useEffect(() => {
    if (window.location.hash !== "#phone") return;
    const id = requestAnimationFrame(() => setNotifySms(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Au moins un canal doit rester actif. Le texto ne compte que s'il a un
  // numéro valide : sans numéro, rien ne part.
  const [notifHint, setNotifHint] = useState("");
  const smsReady = notifySms && !!normalizePhone(phone);
  const toggleEmail = (v: boolean) => {
    if (!v && !smsReady) { setNotifHint(t("notifKeepOne")); return; }
    setNotifHint("");
    setNotifyEmail(v);
  };
  const toggleSms = (v: boolean) => {
    if (!v && !notifyEmail) { setNotifHint(t("notifKeepOne")); return; }
    setNotifHint("");
    setNotifySms(v);
  };

  const saveNotifs = async () => {
    setNotifSaving(true);
    setNotifError("");
    const { error } = await supabase.from("users").update({
      notify_email: notifyEmail,
      notify_sms: notifySms,
    }).eq("id", userId);
    setNotifSaving(false);
    if (error) setNotifError(t("errorSaving"));
    else { setNotifSaved(true); setTimeout(() => setNotifSaved(false), 2500); }
  };

  // Interrupteurs : pas de frappe à attendre — sauvegarde dès le changement
  // d'état plutôt qu'après un délai (delay: 0, mais toujours via le même
  // hook partagé pour rester couvert par le beforeunload ci-dessous).
  const notifAutosaveTrigger = JSON.stringify([notifyEmail, notifySms]);
  const { pending: notifAutosavePending } = useAutosave(
    "notifications",
    notifAutosaveTrigger,
    () => { void saveNotifs(); },
    { delay: 0 }
  );

  // Garde-fou de sortie unique pour les 4 sauvegardes automatiques (Bio, Infos,
  // numéro de cellulaire, Notifications) — en attente, en cours, ou échouée sur
  // n'importe laquelle. La section Sécurité (mot de passe) reste volontairement
  // hors de ce mécanisme, à sauvegarde manuelle uniquement.
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const unsaved =
        bioAutosavePending || bioSaving || bioError ||
        infoAutosavePending || infoSaving || infoError ||
        contactAutosavePending || contactSaving || contactError ||
        notifAutosavePending || notifSaving || notifError;
      if (unsaved) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [
    bioAutosavePending, bioSaving, bioError,
    infoAutosavePending, infoSaving, infoError,
    contactAutosavePending, contactSaving, contactError,
    notifAutosavePending, notifSaving, notifError,
  ]);

  // ── Danger zone ──────────────────────────────────────────────────────────────
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [deactivated, setDeactivated] = useState(false);

  const deactivateAccount = async () => {
    setDeactivating(true);
    await supabase.from("listings").update({ is_published: false }).eq("host_id", userId);
    setDeactivating(false);
    setShowDeactivateConfirm(false);
    setDeactivated(true);
  };

  const initial = (firstName[0] ?? lastName[0] ?? "?").toUpperCase();

  const hostBioBlock = (
    <div>
      <div className="flex justify-end mb-1.5">
        <button
          type="button"
          onClick={generateBio}
          disabled={bioGenerating}
          className={`inline-flex items-center gap-1.5 text-xs disabled:opacity-50 ${TEXT_LINK_CLASSNAME}`}
        >
          {bioGenerating ? (
            <>
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              {t("bioGenerating")}
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
              {t("bioGenerate")}
            </>
          )}
        </button>
      </div>
      <div className="relative">
        <AutoTextarea
          value={bio}
          onChange={(e) => editBio(e.target.value.slice(0, 300))}
          className="w-full border border-[#ebebeb] rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition pb-6"
          rows={4}
          placeholder={t("bioPlaceholder")}
          maxLength={300}
        />
        <span className="absolute bottom-2 right-3 text-xs text-charcoal-400 pointer-events-none">
          {bio.length} / 300
        </span>
      </div>
      <LinkInTextWarning text={bio} kind="bio" onProfilePage />
    </div>
  );

  return (
    <div className="space-y-6">

      {/* ── Informations personnelles ──────────────────────────────────────── */}
      <Section title={t("personalInfo")}>
        {/* Avatar */}
        <div className="flex items-center gap-5">
          <div className="relative w-20 h-20 shrink-0">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={t("avatarAlt")}
                fill
                className="rounded-full object-cover"
                sizes="80px"
              />
            ) : (
              // Sans photo : tout le cercle ouvre la sélection de fichier, et la
              // pastille appareil photo rend l'action évidente.
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={avatarUploading}
                aria-label={t("addPhoto")}
                className="group w-20 h-20 rounded-full bg-charcoal-100 hover:bg-charcoal-200 transition-colors flex items-center justify-center"
              >
                <span className="text-charcoal-600 font-bold text-2xl">{initial}</span>
                <span className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full bg-white border border-[#dddddd] shadow-sm flex items-center justify-center group-hover:border-charcoal-300 transition-colors">
                  <svg className="w-4 h-4 text-charcoal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
                  </svg>
                </span>
              </button>
            )}
            {avatarUploading && (
              <div className="absolute inset-0 rounded-full bg-black/30 flex items-center justify-center">
                <svg className="w-5 h-5 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarUploading}
              className={`text-sm disabled:opacity-50 ${TEXT_LINK_CLASSNAME}`}
            >
              {avatarUrl ? t("changePhoto") : t("addPhoto")}
            </button>
            {avatarUrl && (
              <button
                type="button"
                onClick={deleteAvatar}
                className="text-sm text-charcoal-400 hover:text-error-500 transition-colors"
              >
                {t("deletePhoto")}
              </button>
            )}
            <p className="text-xs text-charcoal-400">{t("photoFormats")}</p>
          </div>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("firstName")}</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={inputCls}
              placeholder="Jean"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("lastName")}</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={inputCls}
              placeholder="Tremblay"
            />
          </div>
        </div>

        {(role === "host" || role === "admin") && (
          <div>
            <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("companyName")}</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className={inputCls}
              placeholder={t("companyNamePlaceholder")}
            />
            <p className="text-xs text-charcoal-400 mt-1">{t("companyNameHint")}</p>
          </div>
        )}

        {(role === "host" || role === "admin") && (
          <div id="site-web" className="scroll-mt-28">
            <label htmlFor="website-url" className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("websiteLabel")}</label>
            <input
              id="website-url"
              type="text"
              inputMode="url"
              autoComplete="url"
              value={websiteUrl}
              onChange={(e) => { setWebsiteUrl(e.target.value); setWebsiteError(""); }}
              onBlur={() => {
                const parsed = normalizeWebsiteUrl(websiteUrl);
                if (parsed.ok) setWebsiteUrl(parsed.value ?? "");
              }}
              maxLength={WEBSITE_URL_MAX_LENGTH}
              className={inputCls}
              placeholder={t("websitePlaceholder")}
              aria-invalid={websiteError ? true : undefined}
            />
            <p className="text-xs text-charcoal-400 mt-1">{t("websiteHint")}</p>
            <ErrorMsg msg={websiteError} />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("email")}</label>
          <input
            type="email"
            value={shownEmail}
            readOnly
            className="w-full border border-[#ebebeb] rounded-xl px-4 py-2.5 text-base bg-charcoal-50 text-charcoal-400 cursor-default focus:outline-none"
          />
          {emailChanged && (
            <p className="text-sm text-success-700 mt-2" role="status">{t("emailChangeDone", { email: emailChanged })}</p>
          )}
          {emailToken && !emailChanged && (
            <div className="mt-3 rounded-xl border border-warning-200 bg-warning-50 p-4">
              <p className="text-sm font-semibold text-charcoal-800">{t("emailChangeConfirmTitle")}</p>
              <p className="text-sm text-charcoal-600 mt-1">{t("emailChangeConfirmDesc")}</p>
              <button
                type="button"
                onClick={confirmEmailChange}
                disabled={emailBusy}
                className="mt-3 bg-action text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-action-hover transition-colors disabled:opacity-50"
              >
                {emailBusy ? t("emailChangeSending") : t("emailChangeConfirmButton")}
              </button>
            </div>
          )}
          {emailSentTo && !emailEditing && !emailChanged && (
            <p className="text-sm text-charcoal-600 mt-2" role="status">{t("emailChangeSent", { email: emailSentTo })}</p>
          )}
          {emailEditing ? (
            <div className="mt-3 space-y-2">
              <label className="block text-sm font-medium text-charcoal-700" htmlFor="new-email">{t("emailChangeNew")}</label>
              <input
                id="new-email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                autoComplete="off"
                className={inputCls}
              />
              <p className="text-xs text-charcoal-400">{t("emailChangeHint")}</p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={requestEmailChange}
                  disabled={emailBusy || !newEmail.trim()}
                  className="bg-action text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-action-hover transition-colors disabled:opacity-50"
                >
                  {emailBusy ? t("emailChangeSending") : t("emailChangeSend")}
                </button>
                <button
                  type="button"
                  onClick={() => { setEmailEditing(false); setNewEmail(""); setEmailChangeError(""); }}
                  className="text-sm font-semibold text-charcoal-600 hover:text-charcoal-800"
                >
                  {tc("cancel")}
                </button>
              </div>
            </div>
          ) : (
            !emailToken && (
              <button
                type="button"
                onClick={() => { setEmailEditing(true); setEmailSentTo(""); }}
                className="mt-2 text-sm font-semibold text-link hover:underline"
              >
                {t("emailChange")}
              </button>
            )
          )}
          <ErrorMsg msg={emailChangeError} />
        </div>

        <div className="flex items-center gap-3">
          <SaveButton saving={infoSaving} saved={infoSaved} onClick={saveInfo} tSave={tc("save")} tSaving={tc("saving")} tSaved={tc("saved")} />
          <ErrorMsg msg={infoError} />
        </div>
      </Section>

      {/* ── Présentation du propriétaire (hosts only) ─────────────────────── */}
      {(role === "host" || role === "admin") && (
        <Section title={t("travelerAboutTitle")} description={t("ownerPresentationDesc")}>
          {hostBioBlock}
          <div className="flex items-center gap-3">
            <SaveButton saving={bioSaving} saved={bioSaved} onClick={saveBio} tSave={tc("save")} tSaving={tc("saving")} tSaved={tc("saved")} />
            <ErrorMsg msg={bioError} />
          </div>
        </Section>
      )}

      {/* ── À propos de vous (voyageurs) — lue par les proprios dans la messagerie ── */}
      {role !== "host" && role !== "admin" && (
        <Section title={t("travelerAboutTitle")} description={t("travelerAboutDesc")}>
          <div>
            <AutoTextarea
              value={bio}
              onChange={(e) => editBio(e.target.value.slice(0, 200))}
              rows={3}
              placeholder={t("travelerAboutPlaceholder")}
              className={`${inputCls} resize-none`}
            />
            <p className="text-xs text-charcoal-400 mt-1 text-right">{bio.length} / 200</p>
          </div>
          <div className="flex items-center gap-3">
            <SaveButton saving={bioSaving} saved={bioSaved} onClick={saveBio} tSave={tc("save")} tSaving={tc("saving")} tSaved={tc("saved")} />
            <ErrorMsg msg={bioError} />
          </div>
        </Section>
      )}

      {/* ── Notifications (nouveaux messages et demandes de prix) ─────────── */}
      <div id="notifications" className="scroll-mt-28">
        <Section title={t("notifications")} description={t("notificationsDesc")}>
          <div className="space-y-5">
            <Toggle
              checked={notifyEmail}
              onChange={toggleEmail}
              label={t("notifEmail")}
              description={t((role === "host" || role === "admin") ? "notifEmailDescHost" : "notifEmailDesc", { email })}
            />
            <div id="phone" className="scroll-mt-28 space-y-3">
              <Toggle
                checked={notifySms}
                onChange={toggleSms}
                label={t("notifSms")}
                description={t((role === "host" || role === "admin") ? "notifSmsDescHost" : "notifSmsDesc")}
              />
              {notifySms && (
                <div>
                  <label className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("mobilePhone")}</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={inputCls}
                    placeholder="418 555-0100"
                  />
                  {!phone.trim() && <p className="text-xs text-warning-700 mt-1">{t("smsNeedsPhone")}</p>}
                  <ErrorMsg msg={contactError} />
                </div>
              )}
            </div>
            {notifHint && <p className="text-sm text-charcoal-600">{notifHint}</p>}
            {!notifyEmail && !smsReady && (
              <p className="text-sm text-warning-700 bg-warning-50 rounded-xl px-4 py-3">{t("notifNoneWarning")}</p>
            )}
          </div>
          <div className="pt-2 flex items-center gap-3">
            <SaveButton saving={notifSaving || contactSaving} saved={notifSaved || contactSaved} onClick={() => { void saveNotifs(); if (notifySms) void saveContact(); }} tSave={tc("save")} tSaving={tc("saving")} tSaved={tc("saved")} />
            <ErrorMsg msg={notifError} />
          </div>
        </Section>
      </div>

      {/* ── Sécurité ──────────────────────────────────────────────────────── */}
      <Section title={t("security")}>
        <form ref={pwdFormRef} onSubmit={changePassword} noValidate className="space-y-4">
          {/* Identifiant du compte : permet à Chrome, Safari et aux gestionnaires de mots de passe de savoir quel mot de passe on change */}
          <input type="text" name="username" autoComplete="username" defaultValue={email} readOnly tabIndex={-1} aria-hidden="true" className="sr-only" />
          <div>
            <label htmlFor="pwd-current" className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("currentPassword")}</label>
            <PasswordInput id="pwd-current" name="current_password" autoComplete="current-password" showLabel={t("showPassword")} hideLabel={t("hidePassword")} describedBy={pwdErrors.current ? "pwd-current-err" : undefined} invalid={!!pwdErrors.current} />
            {pwdErrors.current && <p id="pwd-current-err" className="text-sm text-error-500 mt-1.5" role="alert">{pwdErrors.current}</p>}
          </div>
          <div>
            <label htmlFor="pwd-new" className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("newPassword")}</label>
            <PasswordInput id="pwd-new" name="new_password" autoComplete="new-password" showLabel={t("showPassword")} hideLabel={t("hidePassword")} onCount={setNewPwdLength} describedBy={pwdErrors.next ? "pwd-new-err" : "pwd-new-hint"} invalid={!!pwdErrors.next} />
            <p id="pwd-new-hint" className="text-xs text-charcoal-400 mt-1">
              {t("passwordMinLength")}
              {newPwdLength > 0 && <> {t("passwordCount", { count: newPwdLength })}</>}
            </p>
            {pwdErrors.next && <p id="pwd-new-err" className="text-sm text-error-500 mt-1.5" role="alert">{pwdErrors.next}</p>}
          </div>
          <div>
            <label htmlFor="pwd-confirm" className="block text-sm font-medium text-charcoal-700 mb-1.5">{t("confirmPassword")}</label>
            <PasswordInput id="pwd-confirm" name="confirm_password" autoComplete="new-password" showLabel={t("showPassword")} hideLabel={t("hidePassword")} describedBy={pwdErrors.confirm ? "pwd-confirm-err" : undefined} invalid={!!pwdErrors.confirm} />
            {pwdErrors.confirm && <p id="pwd-confirm-err" className="text-sm text-error-500 mt-1.5" role="alert">{pwdErrors.confirm}</p>}
          </div>
          <TurnstileWidget ref={pwdCaptchaRef} sitekey={TURNSTILE_SITE_KEY} onSuccess={(token) => setPwdCaptcha(token)} onReset={() => setPwdCaptcha(null)} />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={pwdSaving || !pwdCaptcha}
              className="bg-action text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-action-hover transition-colors disabled:opacity-50"
            >
              {pwdSaving ? t("changingPassword") : pwdSaved ? t("passwordChanged") : t("changePassword")}
            </button>
            {pwdErrors.form && <p className="text-sm text-error-500" role="alert">{pwdErrors.form}</p>}
          </div>
        </form>
      </Section>

      {/* ── Langue ────────────────────────────────────────────────────────── */}
      <Section title={t("language")} description={t("languageDesc")}>
        <div className="flex gap-3">
          <LangButton
            selected={preferredLanguage === "fr"}
            onClick={() => changeLanguage("fr")}
            disabled={langSaving}
            label={t("languageFrench")}
          />
          <LangButton
            selected={preferredLanguage === "en"}
            onClick={() => changeLanguage("en")}
            disabled={langSaving}
            label={t("languageEnglish")}
          />
        </div>
        <ErrorMsg msg={langError} />
      </Section>

      {/* ── Zone de danger ─────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-error-100 p-6">
        <h2 className="text-heading-2 font-semibold text-charcoal-800 mb-1">{t("dangerZone")}</h2>
        <p className="text-base text-charcoal-500 mb-5">
          {t("dangerZoneDesc")}
        </p>

        {deactivated ? (
          <div className="bg-error-50 border border-error-100 rounded-xl px-4 py-3 text-sm text-error-700 font-medium">
            {t("deactivated")}
          </div>
        ) : !showDeactivateConfirm ? (
          <button
            type="button"
            onClick={() => setShowDeactivateConfirm(true)}
            className="border border-error-300 text-error-600 px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-error-50 transition-colors"
          >
            {t("deactivate")}
          </button>
        ) : (
          <div className="bg-error-50 border border-error-100 rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold text-error-700">{t("deactivateConfirm")}</p>
            <p className="text-sm text-error-600">
              {t("deactivateWarning")}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={deactivateAccount}
                disabled={deactivating}
                className="bg-error-600 text-white px-5 py-2 rounded-full text-sm font-semibold hover:bg-error-700 transition-colors disabled:opacity-50"
              >
                {deactivating ? t("deactivating") : t("deactivateYes")}
              </button>
              <button
                type="button"
                onClick={() => setShowDeactivateConfirm(false)}
                className="border border-[#ebebeb] text-charcoal-600 px-5 py-2 rounded-full text-sm font-medium hover:bg-charcoal-50 transition-colors"
              >
                {tc("cancel")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
