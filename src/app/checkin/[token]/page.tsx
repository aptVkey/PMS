import { emailKind } from "@/lib/crm-metrics";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { siteSans, siteSerif } from "@/components/site/fonts";
import { SiteNotFoundContent } from "@/components/site/site-not-found";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE } from "@/lib/site";
import {
  CHECKIN_TEXT,
  type CheckinGuest,
  type CheckinLang,
} from "@/lib/checkin";
import { diffDaysISO, todayISO } from "@/lib/date-utils";
import { CheckinForm } from "./checkin-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: `Check-in online · ${SITE.name}` },
  // Página pessoal de cada reserva: nunca indexar.
  robots: { index: false, follow: false },
};

const MONTHS: Record<CheckinLang, string[]> = {
  pt: [
    "jan",
    "fev",
    "mar",
    "abr",
    "mai",
    "jun",
    "jul",
    "ago",
    "set",
    "out",
    "nov",
    "dez",
  ],
  en: [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ],
};
const WEEKDAYS: Record<CheckinLang, string[]> = {
  pt: ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

function longDate(iso: string, lang: CheckinLang) {
  const [y, m, d] = iso.split("-").map(Number);
  const weekday = new Date(y, m - 1, d).getDay();
  return {
    day: String(d),
    month: `${MONTHS[lang][m - 1]} ${y}`,
    weekday: WEEKDAYS[lang][weekday],
  };
}

export default async function CheckinPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { token } = await params;
  const { lang: langParam } = await searchParams;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();

  const acceptLanguage = (await headers()).get("accept-language") ?? "";
  const lang: CheckinLang =
    langParam === "pt" || langParam === "en"
      ? langParam
      : acceptLanguage.toLowerCase().startsWith("pt")
        ? "pt"
        : "en";
  const t = CHECKIN_TEXT[lang];

  const admin = createAdminClient();
  if (!admin) notFound();

  const { data: booking } = await admin
    .from("bookings")
    .select(
      "id, booking_number, status, check_in, check_out, num_adults, num_children, num_infants, checkin_completed_at, guest:guests(name, nationality, birthday, document_type, document_number, email, phone, tax_number), room:rooms(name, property:properties(name))",
    )
    .eq("checkin_token", token)
    .maybeSingle();

  const frame = (children: React.ReactNode) => (
    <div
      className={`site-theme ${siteSerif.variable} ${siteSans.variable} min-h-svh antialiased`}
    >
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
          <p className="site-display text-[24px] leading-none">
            {SITE.name}
            <span className="text-action">.</span>
          </p>
          <a
            href={`?lang=${lang === "pt" ? "en" : "pt"}`}
            className="rounded-pill border border-border px-3 py-1.5 text-[12px] font-medium text-ink-muted hover:border-ink hover:text-ink"
          >
            {t.language}
          </a>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-10">{children}</main>
    </div>
  );

  if (!booking) {
    return (
      <div
        className={`site-theme ${siteSerif.variable} ${siteSans.variable} min-h-svh`}
      >
        <SiteNotFoundContent />
      </div>
    );
  }

  const guest = (
    Array.isArray(booking.guest) ? booking.guest[0] : booking.guest
  ) as {
    name: string;
    nationality: string | null;
    email: string | null;
    phone: string | null;
    tax_number: string | null;
  } | null;
  const room = (
    Array.isArray(booking.room) ? booking.room[0] : booking.room
  ) as {
    name: string;
    property: { name: string } | { name: string }[] | null;
  } | null;
  const property = Array.isArray(room?.property)
    ? room?.property[0]
    : room?.property;
  const placeName = property?.name ?? room?.name ?? SITE.name;

  const closed =
    booking.status === "cancelada" || booking.check_out < todayISO();

  const { data: existing } = await admin
    .from("booking_checkin_guests")
    .select(
      "position, first_name, last_name, birth_date, document_type, document_number, nationality",
    )
    .eq("booking_id", booking.id)
    .order("position");

  const nights = diffDaysISO(booking.check_in, booking.check_out);
  const checkIn = longDate(booking.check_in, lang);
  const checkOut = longDate(booking.check_out, lang);
  const expectedGuests = Math.max(
    1,
    (booking.num_adults ?? 1) +
      (booking.num_children ?? 0) +
      (booking.num_infants ?? 0),
  );
  const [firstName, ...rest] = (guest?.name ?? "").trim().split(/\s+/);

  return frame(
    <>
      <p className="site-eyebrow">{t.title}</p>
      <h1 className="site-display mt-4 text-[clamp(40px,7vw,64px)] leading-[0.95]">
        {placeName}
      </h1>
      <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ink-muted">
        {t.intro}
      </p>

      {/* Datas da estadia */}
      <section
        aria-label={t.stay}
        className="mt-10 grid grid-cols-[1fr_auto_1fr] items-center gap-4 rounded-lg border border-border bg-surface-1 p-5 sm:p-6"
      >
        {[
          { label: t.checkIn, date: checkIn },
          null,
          { label: t.checkOut, date: checkOut },
        ].map((item, index) =>
          item ? (
            <div key={item.label} className={index === 2 ? "text-right" : ""}>
              <p className="site-eyebrow">{item.label}</p>
              <p className="site-display mt-2 text-[44px] leading-none">
                {item.date.day}
              </p>
              <p className="mt-1 text-[13px] text-ink-muted">
                {item.date.weekday}, {item.date.month}
              </p>
            </div>
          ) : (
            <div key="nights" className="flex flex-col items-center">
              <span className="h-px w-12 bg-border sm:w-20" />
              <span className="mt-2 whitespace-nowrap text-[12px] text-ink-subdued">
                {t.nights(nights)}
              </span>
            </div>
          ),
        )}
      </section>

      <div className="mt-10">
        {closed ? (
          <div className="rounded-lg border border-border p-6">
            <h2 className="site-display text-[28px]">{t.closedTitle}</h2>
            <p className="mt-2 text-ink-muted">{t.closedText}</p>
          </div>
        ) : (
          <CheckinForm
            token={token}
            lang={lang}
            completed={Boolean(booking.checkin_completed_at)}
            initialGuests={(existing as CheckinGuest[] | null) ?? []}
            expectedGuests={expectedGuests}
            prefill={{
              first_name: firstName ?? "",
              last_name: rest.join(" "),
              nationality: guest?.nationality ?? "",
              // Emails reencaminhados pela Booking/Airbnb não se mostram.
              email:
                guest?.email && emailKind(guest.email) === "real"
                  ? guest.email
                  : "",
              phone: guest?.phone ?? "",
              tax_number: guest?.tax_number ?? "",
            }}
          />
        )}
      </div>
    </>,
  );
}
