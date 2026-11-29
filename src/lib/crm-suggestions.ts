import { addDaysISO, formatDateLabel } from "@/lib/date-utils";
import { formatBookingCode } from "@/lib/bookings";
import {
  emailKind,
  whatsappNumber,
  type CustomerProfile,
} from "@/lib/crm-metrics";

// Sugestões de tarefas geradas a partir das reservas: o CRM diz o que há a
// fazer hoje, sem ninguém ter de criar tarefas à mão. Uma sugestão desaparece
// quando passa a existir uma tarefa com o mesmo título (feita ou por fazer).

export type SuggestionKind = "checkin" | "welcome" | "contact" | "review";

export const SUGGESTION_LABELS: Record<SuggestionKind, string> = {
  checkin: "Check-in online",
  welcome: "Boas-vindas",
  contact: "Contacto em falta",
  review: "Avaliação",
};

export type TaskSuggestion = {
  key: string;
  kind: SuggestionKind;
  title: string;
  detail: string;
  dueDate: string;
  guestId: string;
  guestName: string;
  // Link de WhatsApp com a mensagem pronta (quando há telefone).
  whatsappUrl: string | null;
};

type SuggestionBooking = {
  id: string;
  booking_number: number;
  guest_id: string;
  check_in: string;
  check_out: string;
  status: string;
  checkin_token?: string;
  checkin_completed_at?: string | null;
  room?: { name: string; property: { name: string } | null } | null;
};

type SuggestionGuest = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
};

function whatsapp(phone: string | null, text: string): string | null {
  const number = whatsappNumber(phone);
  return number
    ? `https://wa.me/${number}?text=${encodeURIComponent(text)}`
    : null;
}

export function buildTaskSuggestions(input: {
  bookings: SuggestionBooking[];
  guests: SuggestionGuest[];
  profiles: Map<string, CustomerProfile>;
  existingTaskTitles: Set<string>;
  today: string;
  origin: string;
}): TaskSuggestion[] {
  const { bookings, guests, profiles, existingTaskTitles, today, origin } =
    input;
  const guestById = new Map(guests.map((g) => [g.id, g]));
  const in3 = addDaysISO(today, 3);
  const in14 = addDaysISO(today, 14);
  const ago7 = addDaysISO(today, -7);
  const out: TaskSuggestion[] = [];

  function push(s: Omit<TaskSuggestion, "key">) {
    if (existingTaskTitles.has(s.title)) return;
    out.push({ ...s, key: s.title });
  }

  for (const b of bookings) {
    if (b.status === "cancelada") continue;
    const guest = guestById.get(b.guest_id);
    if (!guest) continue;
    const code = formatBookingCode(b.booking_number);
    const place = b.room?.property?.name ?? b.room?.name ?? "";
    const firstName = guest.name.split(" ")[0] ?? "";
    const arriving = b.check_in >= today;

    // 1. Chega nos próximos 3 dias e ainda não fez o check-in online.
    if (
      arriving &&
      b.check_in <= in3 &&
      b.checkin_token &&
      !b.checkin_completed_at
    ) {
      const link = `${origin}/checkin/${b.checkin_token}`;
      push({
        kind: "checkin",
        title: `Lembrar check-in online · ${code}`,
        detail: `Chega a ${formatDateLabel(b.check_in)}${place ? ` · ${place}` : ""} · check-in online por preencher`,
        dueDate: today,
        guestId: guest.id,
        guestName: guest.name,
        whatsappUrl: whatsapp(
          guest.phone,
          `Olá ${firstName}! Para agilizar a sua chegada, por favor faça o check-in online / Hi ${firstName}! Please complete your online check-in before arrival: ${link}`,
        ),
      });
    }

    // 2. Cliente que regressa (ou VIP) com chegada nas próximas 2 semanas.
    const profile = profiles.get(guest.id);
    if (
      arriving &&
      b.check_in <= in14 &&
      profile &&
      (profile.bookings >= 2 || profile.vip)
    ) {
      push({
        kind: "welcome",
        title: `Preparar boas-vindas · ${code}`,
        detail: `${profile.bookings >= 2 ? `Regressa pela ${profile.bookings}.ª vez` : "Cliente VIP"} · chega a ${formatDateLabel(b.check_in)}${place ? ` · ${place}` : ""}`,
        dueDate:
          addDaysISO(b.check_in, -1) < today
            ? today
            : addDaysISO(b.check_in, -1),
        guestId: guest.id,
        guestName: guest.name,
        whatsappUrl: null,
      });
    }

    // 3. Chega em breve e não temos como o contactar diretamente.
    if (
      arriving &&
      b.check_in <= in14 &&
      !guest.phone?.trim() &&
      emailKind(guest.email) !== "real"
    ) {
      push({
        kind: "contact",
        title: `Obter contacto · ${code}`,
        detail: `Sem telefone nem e-mail pessoal · chega a ${formatDateLabel(b.check_in)} — pede-o pela mensagem da plataforma`,
        dueDate: today,
        guestId: guest.id,
        guestName: guest.name,
        whatsappUrl: null,
      });
    }

    // 4. Saiu na última semana: pedir avaliação e convidar a reservar direto.
    if (b.check_out < today && b.check_out >= ago7) {
      push({
        kind: "review",
        title: `Pedir avaliação · ${code}`,
        detail: `Saiu a ${formatDateLabel(b.check_out)}${place ? ` · ${place}` : ""} · pede a avaliação e deixa o contacto para reservar direto`,
        dueDate: today,
        guestId: guest.id,
        guestName: guest.name,
        whatsappUrl: whatsapp(
          guest.phone,
          `Olá ${firstName}! Obrigado por ter ficado connosco${place ? ` em ${place}` : ""}. Se gostou, a sua avaliação ajuda-nos muito — e da próxima vez pode reservar diretamente connosco ao melhor preço. / Hi ${firstName}! Thank you for staying with us. If you enjoyed it, a review would mean a lot — and next time you can book directly with us at the best rate.`,
        ),
      });
    }
  }

  const order: Record<SuggestionKind, number> = {
    checkin: 0,
    contact: 1,
    welcome: 2,
    review: 3,
  };
  return out.sort(
    (a, b) =>
      order[a.kind] - order[b.kind] || a.dueDate.localeCompare(b.dueDate),
  );
}
