"use client";

import { useState, useTransition } from "react";
import { Check, Lock, Plus, Trash2 } from "lucide-react";
import {
  CHECKIN_COUNTRIES,
  CHECKIN_TEXT,
  MAX_CHECKIN_GUESTS,
  checkinGuestSchema,
  type CheckinDocumentType,
  type CheckinGuest,
  type CheckinLang,
} from "@/lib/checkin";
import { submitCheckin } from "./actions";

type Draft = {
  key: number;
  first_name: string;
  last_name: string;
  birth_date: string;
  document_type: CheckinDocumentType | "";
  document_number: string;
  nationality: string;
  // Quando o país não está na lista, escreve-se à mão.
  otherCountry: boolean;
};

const OTHER = "__other__";

const inputClass =
  "min-h-12 w-full rounded-md border bg-canvas px-3.5 text-[15px] text-ink placeholder:text-ink-subdued focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10";

export function CheckinForm({
  token,
  lang,
  completed,
  initialGuests,
  expectedGuests,
  prefill,
}: {
  token: string;
  lang: CheckinLang;
  completed: boolean;
  initialGuests: CheckinGuest[];
  expectedGuests: number;
  prefill: {
    first_name: string;
    last_name: string;
    nationality: string;
    email: string;
    phone: string;
    tax_number: string;
  };
}) {
  const t = CHECKIN_TEXT[lang];
  const knownCountries = new Set(CHECKIN_COUNTRIES.map((c) => c.pt));
  const countries = [...CHECKIN_COUNTRIES].sort((a, b) =>
    (lang === "pt" ? a.pt : a.en).localeCompare(lang === "pt" ? b.pt : b.en),
  );

  const [guests, setGuests] = useState<Draft[]>(() => {
    if (initialGuests.length > 0) {
      return initialGuests.map((g, index) => ({
        key: index,
        first_name: g.first_name,
        last_name: g.last_name,
        birth_date: g.birth_date,
        document_type: g.document_type,
        document_number: g.document_number,
        nationality: g.nationality,
        otherCountry: !knownCountries.has(g.nationality),
      }));
    }
    return Array.from(
      { length: Math.min(expectedGuests, MAX_CHECKIN_GUESTS) },
      (_, index) => ({
        key: index,
        first_name: index === 0 ? prefill.first_name : "",
        last_name: index === 0 ? prefill.last_name : "",
        birth_date: "",
        document_type: "",
        document_number: "",
        nationality: index === 0 ? prefill.nationality : "",
        otherCountry:
          index === 0 &&
          !!prefill.nationality &&
          !knownCountries.has(prefill.nationality),
      }),
    );
  });
  const [invalid, setInvalid] = useState<Record<string, boolean>>({});
  const [invoiceTaxNumber, setInvoiceTaxNumber] = useState(prefill.tax_number);
  const [contactEmail, setContactEmail] = useState(prefill.email);
  const [contactPhone, setContactPhone] = useState(prefill.phone);
  const [contactInvalid, setContactInvalid] = useState<{
    email?: boolean;
    phone?: boolean;
  }>({});
  const [status, setStatus] = useState<
    "idle" | "done" | "error" | "server" | "closed"
  >(completed && initialGuests.length > 0 ? "done" : "idle");
  const [editing, setEditing] = useState(
    !(completed && initialGuests.length > 0),
  );
  const [pending, startTransition] = useTransition();

  function update(key: number, patch: Partial<Draft>) {
    setGuests((list) =>
      list.map((g) => (g.key === key ? { ...g, ...patch } : g)),
    );
    setInvalid((current) => {
      const next = { ...current };
      for (const field of Object.keys(patch)) delete next[`${key}.${field}`];
      return next;
    });
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const errors: Record<string, boolean> = {};
    const payload = guests.map((g) => {
      const value = {
        first_name: g.first_name,
        last_name: g.last_name,
        birth_date: g.birth_date,
        document_type: g.document_type,
        document_number: g.document_number,
        nationality: g.nationality,
      };
      const result = checkinGuestSchema.safeParse(value);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors[`${g.key}.${String(issue.path[0])}`] = true;
        }
      }
      return value;
    });
    setInvalid(errors);
    const emailValue = contactEmail.trim();
    const phoneValue = contactPhone.trim();
    const badContact = {
      email:
        emailValue !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue),
      phone: phoneValue !== "" && !/^[+0-9 ()-]{6,30}$/.test(phoneValue),
    };
    setContactInvalid(badContact);
    if (
      Object.keys(errors).length > 0 ||
      badContact.email ||
      badContact.phone
    ) {
      setStatus("error");
      return;
    }
    startTransition(async () => {
      const result = await submitCheckin({
        token,
        guests: payload,
        invoice_tax_number: invoiceTaxNumber.trim(),
        contact_email: contactEmail.trim(),
        contact_phone: contactPhone.trim(),
      });
      if (result.ok) {
        setStatus("done");
        setEditing(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setStatus(result.error === "closed" ? "closed" : "server");
      }
    });
  }

  if (!editing && status === "done") {
    return (
      <div className="rounded-lg border border-border bg-surface-1 p-6 sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-canvas">
          <Check className="h-5 w-5" strokeWidth={2.5} />
        </span>
        <h2 className="site-display mt-5 text-[32px] leading-none">
          {t.doneTitle}
        </h2>
        <p className="mt-3 text-ink-muted">{t.doneText}</p>
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {guests.map((g, index) => (
            <li
              key={g.key}
              className="flex items-center justify-between gap-3 py-3 text-[14px]"
            >
              <span className="font-medium text-ink">
                {g.first_name} {g.last_name}
              </span>
              <span className="text-ink-subdued">
                {index === 0 ? t.mainGuest : t.guest(index + 1)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[13px] text-ink-subdued">{t.doneEdit}</p>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="mt-3 rounded-pill border border-border px-5 py-2.5 text-[14px] font-medium text-ink hover:border-ink"
        >
          {t.update}
        </button>
      </div>
    );
  }

  const fieldClass = (key: number, field: string) =>
    `${inputClass} ${invalid[`${key}.${field}`] ? "border-error ring-2 ring-error/15" : "border-border"}`;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {guests.map((g, index) => (
        <fieldset
          key={g.key}
          className="rounded-lg border border-border p-5 sm:p-6"
        >
          <legend className="sr-only">{t.guest(index + 1)}</legend>
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-canvas">
                {index + 1}
              </span>
              <span className="site-display text-[22px] leading-none">
                {index === 0 ? t.mainGuest : t.guest(index + 1)}
              </span>
            </p>
            {index > 0 && (
              <button
                type="button"
                onClick={() =>
                  setGuests((list) => list.filter((x) => x.key !== g.key))
                }
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] text-ink-subdued hover:text-error"
              >
                <Trash2 className="h-4 w-4" />
                {t.removeGuest}
              </button>
            )}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-ink">
                {t.firstName}
              </span>
              <input
                value={g.first_name}
                onChange={(e) => update(g.key, { first_name: e.target.value })}
                autoComplete={index === 0 ? "given-name" : "off"}
                className={fieldClass(g.key, "first_name")}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-ink">
                {t.lastName}
              </span>
              <input
                value={g.last_name}
                onChange={(e) => update(g.key, { last_name: e.target.value })}
                autoComplete={index === 0 ? "family-name" : "off"}
                className={fieldClass(g.key, "last_name")}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-ink">
                {t.birthDate}
              </span>
              <input
                type="date"
                value={g.birth_date}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => update(g.key, { birth_date: e.target.value })}
                autoComplete={index === 0 ? "bday" : "off"}
                className={fieldClass(g.key, "birth_date")}
              />
            </label>
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-ink">
                {t.nationality}
              </span>
              <select
                value={g.otherCountry ? OTHER : g.nationality}
                onChange={(e) =>
                  e.target.value === OTHER
                    ? update(g.key, { otherCountry: true, nationality: "" })
                    : update(g.key, {
                        otherCountry: false,
                        nationality: e.target.value,
                      })
                }
                aria-label={t.nationality}
                className={fieldClass(g.key, "nationality")}
              >
                <option value="">{t.choose}</option>
                {countries.map((c) => (
                  <option key={c.pt} value={c.pt}>
                    {lang === "pt" ? c.pt : c.en}
                  </option>
                ))}
                <option value={OTHER}>{t.otherCountry}</option>
              </select>
              {g.otherCountry && (
                <input
                  value={g.nationality}
                  onChange={(e) =>
                    update(g.key, { nationality: e.target.value })
                  }
                  placeholder={t.otherCountryLabel}
                  aria-label={t.otherCountryLabel}
                  className={`${fieldClass(g.key, "nationality")} mt-2`}
                />
              )}
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-[13px] font-medium text-ink">
                {t.documentType}
              </span>
              <div
                role="radiogroup"
                aria-label={t.documentType}
                className={`grid grid-cols-2 gap-2 rounded-md ${invalid[`${g.key}.document_type`] ? "ring-2 ring-error/30" : ""}`}
              >
                {(
                  [
                    ["passaporte", t.passport],
                    ["cartao_identificacao", t.idCard],
                  ] as const
                ).map(([value, label]) => {
                  const active = g.document_type === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => update(g.key, { document_type: value })}
                      className={`min-h-12 rounded-md border px-3 text-[14px] font-medium transition-colors ${
                        active
                          ? "border-ink bg-ink text-canvas"
                          : "border-border bg-canvas text-ink hover:border-ink"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-[13px] font-medium text-ink">
                {t.documentNumber}
              </span>
              <input
                value={g.document_number}
                onChange={(e) =>
                  update(g.key, { document_number: e.target.value })
                }
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                className={`${fieldClass(g.key, "document_number")} font-mono uppercase tracking-wider`}
              />
            </label>
          </div>
        </fieldset>
      ))}

      {guests.length < MAX_CHECKIN_GUESTS && (
        <button
          type="button"
          onClick={() =>
            setGuests((list) => [
              ...list,
              {
                key: Math.max(...list.map((x) => x.key)) + 1,
                first_name: "",
                last_name: "",
                birth_date: "",
                document_type: "",
                document_number: "",
                nationality: "",
                otherCountry: false,
              },
            ])
          }
          className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-dashed border-border text-[14px] font-medium text-ink-muted hover:border-ink hover:text-ink"
        >
          <Plus className="h-4 w-4" />
          {t.addGuest}
        </button>
      )}

      <fieldset className="flex flex-col gap-3 rounded-lg border border-border p-5 sm:p-6">
        <legend className="sr-only">{t.invoiceTitle}</legend>
        <p className="site-display text-[22px] leading-none">
          {t.invoiceTitle}
        </p>
        <p className="text-[13px] leading-relaxed text-ink-muted">
          {t.invoiceHint}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink">
            {t.contactEmail}
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              autoComplete="email"
              maxLength={200}
              className={`${inputClass} ${contactInvalid.email ? "border-error ring-2 ring-error/15" : "border-border"}`}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink">
            {t.contactPhone}
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              autoComplete="tel"
              maxLength={30}
              className={`${inputClass} ${contactInvalid.phone ? "border-error ring-2 ring-error/15" : "border-border"}`}
            />
          </label>
        </div>
        <label className="flex max-w-sm flex-col gap-1.5 text-[13px] font-medium text-ink">
          {t.invoiceTaxNumber}
          <input
            value={invoiceTaxNumber}
            onChange={(e) => setInvoiceTaxNumber(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            maxLength={30}
            className={`${inputClass} border-border font-mono uppercase tracking-wider`}
          />
        </label>
      </fieldset>

      {status === "error" && (
        <p role="alert" className="text-[14px] font-medium text-error">
          {t.error}
        </p>
      )}
      {status === "server" && (
        <p role="alert" className="text-[14px] font-medium text-error">
          {t.serverError}
        </p>
      )}
      {status === "closed" && (
        <p role="alert" className="text-[14px] font-medium text-error">
          {t.closedText}
        </p>
      )}

      <div className="flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex max-w-md items-start gap-2 text-[12px] leading-relaxed text-ink-subdued">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {t.privacy}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 shrink-0 rounded-pill bg-ink px-7 text-[15px] font-medium text-canvas transition-colors hover:bg-action disabled:opacity-60"
        >
          {pending ? t.submitting : t.submit}
        </button>
      </div>
    </form>
  );
}
