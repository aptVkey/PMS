import { diffDaysISO } from "@/lib/date-utils";

// Métricas de cliente para o CRM: LTV, AOV, frequência, alojamentos, segmento
// e completude do perfil. Funções puras — o mesmo cálculo serve a lista, a
// ficha, os indicadores e a exportação.

export type MetricsBooking = {
  guest_id: string;
  check_in: string;
  check_out: string;
  status: string;
  total_amount: number;
  channel: string | null;
  room?: { name: string; property: { name: string } | null } | null;
};

export type MetricsGuest = {
  id: string;
  email: string | null;
  phone: string | null;
  nationality: string | null;
  birthday: string | null;
  document_number: string | null;
};

export const CUSTOMER_SEGMENTS = [
  "reserva_ativa",
  "leal",
  "em_risco",
  "novo",
  "a_reconquistar",
  "inativo",
  "sem_estadias",
] as const;
export type CustomerSegment = (typeof CUSTOMER_SEGMENTS)[number];

export const CUSTOMER_SEGMENT_LABELS: Record<CustomerSegment, string> = {
  reserva_ativa: "Reserva ativa",
  leal: "Leal",
  em_risco: "Leal em risco",
  novo: "Novo",
  a_reconquistar: "A reconquistar",
  inativo: "Inativo",
  sem_estadias: "Sem estadias",
};

export const CUSTOMER_SEGMENT_HINTS: Record<CustomerSegment, string> = {
  reserva_ativa: "Tem uma estadia marcada ou a decorrer.",
  leal: "2 ou mais estadias, a última há menos de 18 meses.",
  em_risco: "Já voltou antes, mas não fica há mais de 18 meses.",
  novo: "1 estadia nos últimos 6 meses — boa altura para fidelizar.",
  a_reconquistar:
    "1 estadia há 6 a 18 meses — o melhor alvo para uma oferta direta.",
  inativo: "Sem estadias há mais de 18 meses.",
  sem_estadias: "Ainda sem reservas concluídas.",
};

export const CUSTOMER_SEGMENT_STYLES: Record<CustomerSegment, string> = {
  reserva_ativa: "bg-aurora/15 text-aurora",
  leal: "bg-success/15 text-success",
  em_risco: "bg-error/15 text-error",
  novo: "bg-action/15 text-action",
  a_reconquistar: "bg-highlight/15 text-highlight-ink",
  inativo: "bg-ink-subdued/15 text-ink-subdued",
  sem_estadias: "bg-surface-2 text-ink-subdued",
};

export type PropertyStay = {
  name: string;
  stays: number;
  nights: number;
  value: number;
  units: string[];
};

export type CustomerProfile = {
  guestId: string;
  bookings: number;
  cancelled: number;
  ltv: number;
  aov: number;
  nights: number;
  avgNights: number;
  firstStay: string | null;
  lastStay: string | null;
  nextStay: string | null;
  // Reservas por ano desde a primeira estadia (mínimo de 1 ano de base).
  frequencyPerYear: number;
  // Dias médios entre estadias (só com 2 ou mais).
  avgDaysBetween: number | null;
  daysSinceLastStay: number | null;
  properties: PropertyStay[];
  channels: Record<string, number>;
  directBookings: number;
  segment: CustomerSegment;
  vip: boolean;
  completeness: { score: number; missing: string[] };
  emailKind: EmailKind;
};

export type EmailKind = "real" | "booking" | "airbnb" | "none";

// E-mails reencaminhados pelas plataformas não servem para marketing.
export function emailKind(email: string | null): EmailKind {
  if (!email || !email.trim()) return "none";
  const value = email.toLowerCase();
  if (value.endsWith("@guest.booking.com")) return "booking";
  if (value.includes("airbnb.com")) return "airbnb";
  return "real";
}

export const EMAIL_KIND_LABELS: Record<EmailKind, string> = {
  real: "E-mail pessoal",
  booking: "Reencaminhado Booking",
  airbnb: "Reencaminhado Airbnb",
  none: "Sem e-mail",
};

const DIRECT_CHANNELS = ["direto", "website", "site", "telefone"];
function isDirect(channel: string | null): boolean {
  return !!channel && DIRECT_CHANNELS.includes(channel.trim().toLowerCase());
}

// Número de telefone para o link do WhatsApp (só dígitos, com indicativo).
export function whatsappNumber(phone: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else if (/^9\d{8}$/.test(digits)) digits = `351${digits}`;
  digits = digits.replace(/\D/g, "");
  return digits.length >= 9 && digits.length <= 15 ? digits : null;
}

function completeness(guest: MetricsGuest): CustomerProfile["completeness"] {
  const checks: [boolean, string][] = [
    [emailKind(guest.email) === "real", "E-mail pessoal"],
    [!!guest.phone?.trim(), "Telefone"],
    [!!guest.nationality?.trim(), "Nacionalidade"],
    [!!guest.birthday, "Data de nascimento"],
    [!!guest.document_number?.trim(), "Documento"],
  ];
  const done = checks.filter(([ok]) => ok).length;
  return {
    score: Math.round((done / checks.length) * 100),
    missing: checks.filter(([ok]) => !ok).map(([, label]) => label),
  };
}

export function customerSegmentFor(
  stays: number,
  hasCurrentOrNext: boolean,
  daysSinceLast: number | null,
): CustomerSegment {
  if (hasCurrentOrNext) return "reserva_ativa";
  if (stays === 0 || daysSinceLast === null) return "sem_estadias";
  if (stays >= 2) return daysSinceLast <= 548 ? "leal" : "em_risco";
  if (daysSinceLast <= 183) return "novo";
  if (daysSinceLast <= 548) return "a_reconquistar";
  return "inativo";
}

export function buildCustomerProfiles(
  guests: MetricsGuest[],
  bookings: MetricsBooking[],
  today: string,
): Map<string, CustomerProfile> {
  const byGuest = new Map<string, MetricsBooking[]>();
  for (const booking of bookings) {
    const list = byGuest.get(booking.guest_id);
    if (list) list.push(booking);
    else byGuest.set(booking.guest_id, [booking]);
  }

  const profiles = new Map<string, CustomerProfile>();
  for (const guest of guests) {
    const all = byGuest.get(guest.id) ?? [];
    const active = all
      .filter((b) => b.status !== "cancelada")
      .sort((a, b) => a.check_in.localeCompare(b.check_in));

    let ltv = 0;
    let nights = 0;
    let directBookings = 0;
    let lastStay: string | null = null;
    let nextStay: string | null = null;
    const channels: Record<string, number> = {};
    const properties = new Map<string, PropertyStay>();

    for (const b of active) {
      const stayNights = Math.max(0, diffDaysISO(b.check_in, b.check_out));
      ltv += b.total_amount;
      nights += stayNights;
      const channel = b.channel || "Sem canal";
      channels[channel] = (channels[channel] ?? 0) + 1;
      if (isDirect(b.channel)) directBookings += 1;
      if (b.check_in <= today && (!lastStay || b.check_out > lastStay)) {
        lastStay = b.check_out;
      }
      if (b.check_out > today && (!nextStay || b.check_in < nextStay)) {
        nextStay = b.check_in;
      }
      const propertyName = b.room?.property?.name ?? b.room?.name ?? "—";
      const entry = properties.get(propertyName) ?? {
        name: propertyName,
        stays: 0,
        nights: 0,
        value: 0,
        units: [],
      };
      entry.stays += 1;
      entry.nights += stayNights;
      entry.value += b.total_amount;
      if (b.room?.name && !entry.units.includes(b.room.name)) {
        entry.units.push(b.room.name);
      }
      properties.set(propertyName, entry);
    }

    const count = active.length;
    const firstStay = active[0]?.check_in ?? null;
    const daysSinceLastStay = lastStay
      ? Math.max(0, diffDaysISO(lastStay, today))
      : null;
    const yearsActive = firstStay
      ? Math.max(1, diffDaysISO(firstStay, today) / 365)
      : 1;
    let avgDaysBetween: number | null = null;
    if (count >= 2) {
      let gaps = 0;
      for (let i = 1; i < count; i++) {
        gaps += diffDaysISO(active[i - 1].check_in, active[i].check_in);
      }
      avgDaysBetween = Math.round(gaps / (count - 1));
    }

    profiles.set(guest.id, {
      guestId: guest.id,
      bookings: count,
      cancelled: all.length - count,
      ltv,
      aov: count > 0 ? ltv / count : 0,
      nights,
      avgNights: count > 0 ? nights / count : 0,
      firstStay,
      lastStay,
      nextStay,
      frequencyPerYear: count / yearsActive,
      avgDaysBetween,
      daysSinceLastStay,
      properties: Array.from(properties.values()).sort(
        (a, b) => b.value - a.value,
      ),
      channels,
      directBookings,
      segment: customerSegmentFor(count, !!nextStay, daysSinceLastStay),
      vip: false,
      completeness: completeness(guest),
      emailKind: emailKind(guest.email),
    });
  }

  // VIP: 10% de clientes com maior LTV (só entre quem já tem estadias).
  const ranked = Array.from(profiles.values())
    .filter((p) => p.ltv > 0)
    .sort((a, b) => b.ltv - a.ltv);
  const vipCount = Math.max(1, Math.floor(ranked.length * 0.1));
  for (const profile of ranked.slice(0, vipCount)) profile.vip = true;

  return profiles;
}

export type CrmOverview = {
  customers: number;
  withStays: number;
  avgLtv: number;
  avgAov: number;
  // Reservas por cliente (frequência média de compra).
  bookingsPerCustomer: number;
  repeatRate: number;
  directShare: number;
  totalRevenue: number;
  segments: Record<CustomerSegment, number>;
  data: {
    realEmail: number;
    phone: number;
    nationality: number;
    birthday: number;
    document: number;
  };
};

export function buildOverview(
  guests: MetricsGuest[],
  profiles: Map<string, CustomerProfile>,
): CrmOverview {
  const list = guests
    .map((g) => profiles.get(g.id))
    .filter((p): p is CustomerProfile => !!p);
  const withStays = list.filter((p) => p.bookings > 0);
  const totalRevenue = withStays.reduce((s, p) => s + p.ltv, 0);
  const totalBookings = withStays.reduce((s, p) => s + p.bookings, 0);
  const directBookings = withStays.reduce((s, p) => s + p.directBookings, 0);
  const segments = Object.fromEntries(
    CUSTOMER_SEGMENTS.map((s) => [s, 0]),
  ) as Record<CustomerSegment, number>;
  for (const p of list) segments[p.segment] += 1;

  return {
    customers: guests.length,
    withStays: withStays.length,
    avgLtv: withStays.length ? totalRevenue / withStays.length : 0,
    avgAov: totalBookings ? totalRevenue / totalBookings : 0,
    bookingsPerCustomer: withStays.length
      ? totalBookings / withStays.length
      : 0,
    repeatRate: withStays.length
      ? withStays.filter((p) => p.bookings >= 2).length / withStays.length
      : 0,
    directShare: totalBookings ? directBookings / totalBookings : 0,
    totalRevenue,
    segments,
    data: {
      realEmail: guests.filter((g) => emailKind(g.email) === "real").length,
      phone: guests.filter((g) => !!g.phone?.trim()).length,
      nationality: guests.filter((g) => !!g.nationality?.trim()).length,
      birthday: guests.filter((g) => !!g.birthday).length,
      document: guests.filter((g) => !!g.document_number?.trim()).length,
    },
  };
}
