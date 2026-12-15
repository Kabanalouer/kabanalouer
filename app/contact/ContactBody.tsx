"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { trackEvent } from "@/lib/analytics";
import { fr } from "@/lib/frTypography";
import { localePath } from "@/lib/localePath";
import { CONTACT, CONTACT_SUBJECTS, type ContactSubject } from "@/content/contact";
import { StandaloneCreateListingLink } from "@/components/devenir-hote/OwnerAccess";
import { SocialButtons } from "@/components/SocialLinks";
import { submitContactForm, type ContactFormState } from "./actions";

// Corps de la page Nous contacter : bloc « Avant d'écrire » + coordonnées (colonne de gauche) et formulaire (colonne de droite).
// Le sujet choisi dans le formulaire change le bloc d'aide, le texte d'exemple du message et les champs affichés, d'où un seul
// composant client pour les deux colonnes. Sur mobile, le formulaire passe en premier. Le traitement serveur (app/contact/actions.ts)
// n'a pas changé : mêmes protections (piège à robots, limites d'envoi), mêmes courriels.

const initialState: ContactFormState = { status: "idle" };

const BTN_WHITE = "inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-white px-4 py-3 text-sm font-bold leading-none text-[color:var(--bg-inverse)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]";
const FIELD = "w-full rounded-[var(--radius-sm)] border border-[var(--border-2)] bg-white px-[14px] py-[13px] text-base text-charcoal-800 placeholder:text-[var(--fg-3)] focus:border-[var(--fg-1)] focus:outline-none focus:shadow-[var(--shadow-focus)] transition-colors";
const LABEL = "mb-1.5 block text-sm font-semibold text-charcoal-800";
const ERR = "mt-1.5 text-sm text-error-600";

export default function ContactBody({ initialSubject }: { initialSubject: ContactSubject }) {
  const locale = useLocale();
  const isEn = locale === "en";
  const c = CONTACT[isEn ? "en" : "fr"];
  const tx = (s: string) => (isEn ? s : fr(s));
  const [subject, setSubject] = useState<ContactSubject>(initialSubject);
  const [formKey, setFormKey] = useState(0);
  const help = c.subjects[subject].help;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[900px]:gap-[clamp(40px,5vw,72px)]">
      {/* Gauche : aide contextuelle + coordonnées (sous le formulaire sur mobile) */}
      <div className="order-2 flex flex-col gap-8 min-[900px]:order-1">
        {help && (
          <section key={subject} className="contact-fade section-dark rounded-[var(--radius-xl)] bg-[var(--bg-inverse)] p-[clamp(24px,3vw,32px)]" aria-label={c.help.eyebrow}>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[color:var(--fg-eyebrow-on-inverse)]">{tx(c.help.eyebrow)}</p>
            <h3 className="mt-3 text-balance text-[length:clamp(22px,2.4vw,28px)] font-extrabold leading-[1.1] tracking-h3 text-white">{tx(help.title)}</h3>
            <p className="mt-3 text-pretty text-base leading-[1.6] text-[color:var(--fg-muted-on-inverse)]">{tx(help.text)}</p>
            <div className="mt-6 flex flex-wrap gap-3 max-[480px]:flex-col">
              {help.buttons.map((b) =>
                b.href === "create" ? (
                  <StandaloneCreateListingLink key={b.label} emplacement="contact_aide_proprio" className={`${BTN_WHITE} max-[480px]:w-full`}>
                    {tx(b.label)}
                  </StandaloneCreateListingLink>
                ) : (
                  <Link key={b.label} href={localePath(b.href, locale)} className={`${BTN_WHITE} max-[480px]:w-full`}>
                    {tx(b.label)}
                  </Link>
                )
              )}
            </div>
          </section>
        )}

        <div className={`flex flex-col gap-6 ${help ? "border-t border-[var(--border-1)] pt-8" : ""}`}>
          <div>
            <p className="text-[13px] font-semibold text-[var(--fg-3)]">{tx(c.coords.emailLabel)}</p>
            <a href="mailto:info@kabanalouer.ca" className="mt-1 inline-block text-[17px] font-semibold text-link underline-offset-4 hover:underline">
              info@kabanalouer.ca
            </a>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[var(--fg-3)]">{tx(c.coords.hoursLabel)}</p>
            <p className="mt-1 text-[17px] text-charcoal-800">{tx(c.coords.hours)}</p>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[var(--fg-3)]">{tx(c.coords.socialLabel)}</p>
            <p className="mt-1 text-[17px] text-charcoal-800">{tx(c.coords.socialText)}</p>
            <SocialButtons className="mt-3" />
          </div>
        </div>
      </div>

      {/* Droite : formulaire (en premier sur mobile) */}
      <div className="order-1 min-[900px]:order-2">
        <ContactForm key={formKey} subject={subject} onSubject={setSubject} onReset={() => setFormKey((k) => k + 1)} />
      </div>
    </div>
  );
}

function ContactForm({ subject, onSubject, onReset }: { subject: ContactSubject; onSubject: (s: ContactSubject) => void; onReset: () => void }) {
  const locale = useLocale();
  const isEn = locale === "en";
  const c = CONTACT[isEn ? "en" : "fr"];
  const tx = (s: string) => (isEn ? s : fr(s));
  const [state, formAction, isPending] = useActionState(submitContactForm, initialState);
  // Champs contrôlés : en cas d'erreur du serveur, le texte saisi reste en place (un formulaire d'action React se vide sinon)
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [chalet, setChalet] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  // Page précédente et type d'appareil, envoyés seulement avec « Une idée ou un problème »
  const [referrer, setReferrer] = useState("");
  const [device, setDevice] = useState("");
  const radios = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setReferrer(document.referrer);
    setDevice(/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "ordinateur");
  }, []);

  useEffect(() => {
    if (state.status === "success") trackEvent("contact_form_submit");
  }, [state.status]);

  function validate(): boolean {
    const next: typeof errors = {};
    if (!name.trim()) next.name = c.form.errName;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = c.form.errEmail;
    if (message.trim().length < 10) next.message = c.form.errMessage;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    if (!validate()) e.preventDefault();
  }

  function onRadioKey(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (index + dir + CONTACT_SUBJECTS.length) % CONTACT_SUBJECTS.length;
    onSubject(CONTACT_SUBJECTS[next]);
    radios.current[next]?.focus();
  }

  if (state.status === "success") {
    return (
      <div className="rounded-[var(--radius-xl)] border border-[var(--border-1)] bg-white p-[clamp(24px,3vw,36px)]" role="status">
        <h2 className="text-2xl font-extrabold tracking-h2 text-charcoal-800">{tx(c.form.successTitle)}</h2>
        <p className="mt-3 text-base leading-[1.6] text-[var(--fg-2)]">{tx(c.form.successBody)}</p>
        <button
          type="button"
          onClick={onReset}
          className="mt-6 text-base font-semibold text-link underline-offset-4 hover:underline focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]"
        >
          {tx(c.form.another)}
        </button>
      </div>
    );
  }

  const sendDetails = subject === "idee";

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-[18px] rounded-[var(--radius-xl)] border border-[var(--border-1)] bg-white p-[clamp(24px,3vw,36px)]">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="subject" value={subject} />
      {sendDetails && <input type="hidden" name="referrer" value={referrer} />}
      {sendDetails && <input type="hidden" name="device" value={device} />}
      {/* Piège à robots : invisible pour les humains, rempli par les robots */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <h2 className="text-2xl font-extrabold tracking-h2 text-charcoal-800">{tx(c.form.title)}</h2>

      <div>
        <p id="subject-label" className={LABEL}>{tx(c.form.subjectLabel)}</p>
        <div role="radiogroup" aria-labelledby="subject-label" className="flex flex-wrap gap-2">
          {CONTACT_SUBJECTS.map((key, i) => {
            const active = key === subject;
            return (
              <button
                key={key}
                ref={(el) => { radios.current[i] = el; }}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                onClick={() => onSubject(key)}
                onKeyDown={(e) => onRadioKey(e, i)}
                className={`min-h-[44px] rounded-[var(--radius-pill)] border px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] md:min-h-0 ${
                  active ? "border-[var(--fg-1)] bg-[var(--fg-1)] text-white" : "border-[var(--border-2)] bg-white text-charcoal-800 hover:border-[var(--fg-1)]"
                }`}
              >
                {tx(c.subjects[key].label)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[18px] min-[480px]:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className={LABEL}>{tx(c.form.name)}</label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "contact-name-err" : undefined}
            placeholder={c.form.namePlaceholder}
            className={FIELD}
          />
          {errors.name && <p id="contact-name-err" className={ERR}>{tx(errors.name)}</p>}
        </div>
        <div>
          <label htmlFor="contact-email" className={LABEL}>{tx(c.form.email)}</label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "contact-email-err" : undefined}
            placeholder={c.form.emailPlaceholder}
            className={FIELD}
          />
          {errors.email && <p id="contact-email-err" className={ERR}>{tx(errors.email)}</p>}
        </div>
      </div>

      {subject === "proprio" && (
        <div>
          <label htmlFor="contact-chalet" className={LABEL}>
            {tx(c.form.chalet)} <span className="font-normal text-[var(--fg-3)]">{tx(c.form.optional)}</span>
          </label>
          <input
            id="contact-chalet"
            name="chalet"
            type="text"
            value={chalet}
            onChange={(e) => setChalet(e.target.value)}
            placeholder={c.form.chaletPlaceholder}
            className={FIELD}
          />
        </div>
      )}

      <div>
        <label htmlFor="contact-message" className={LABEL}>{tx(c.form.message)}</label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? "contact-message-err" : undefined}
          placeholder={tx(c.subjects[subject].placeholder)}
          className={`${FIELD} resize-y`}
        />
        {errors.message && <p id="contact-message-err" className={ERR}>{tx(errors.message)}</p>}
      </div>

      <div>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-action px-7 py-[15px] text-[15px] font-bold leading-none text-white transition-colors hover:bg-action-hover active:bg-action-press focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] disabled:cursor-not-allowed disabled:opacity-60 max-[480px]:w-full"
        >
          {isPending ? tx(c.form.sending) : tx(c.form.submit)}
        </button>
        {state.status === "error" && (
          <p role="alert" className="mt-3 text-sm text-error-600">
            {state.message} {tx(c.form.errServer)}
          </p>
        )}
        <p className="mt-3 text-[13px] text-[var(--fg-3)]">{tx(c.form.note)}</p>
      </div>
    </form>
  );
}
