"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkinSubmissionSchema } from "@/lib/checkin";
import { todayISO } from "@/lib/date-utils";
import { emailKind } from "@/lib/crm-metrics";

export type CheckinResult =
  { ok: true } | { ok: false; error: "invalid" | "closed" | "server" };

// Formulário público: valida tudo no servidor e só escreve na reserva a que
// o token pertence. A chave de serviço nunca sai do servidor.
export async function submitCheckin(input: unknown): Promise<CheckinResult> {
  const parsed = checkinSubmissionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { token, guests, invoice_tax_number, contact_email, contact_phone } =
    parsed.data;

  const admin = createAdminClient();
  if (!admin) return { ok: false, error: "server" };

  const { data: booking } = await admin
    .from("bookings")
    .select("id, status, check_out, guest_id")
    .eq("checkin_token", token)
    .maybeSingle();
  if (!booking) return { ok: false, error: "invalid" };
  if (booking.status === "cancelada" || booking.check_out < todayISO()) {
    return { ok: false, error: "closed" };
  }

  // Substitui o registo anterior (o hóspede pode corrigir os dados).
  const { error: deleteError } = await admin
    .from("booking_checkin_guests")
    .delete()
    .eq("booking_id", booking.id);
  if (deleteError) return { ok: false, error: "server" };

  const { error: insertError } = await admin
    .from("booking_checkin_guests")
    .insert(
      guests.map((guest, index) => ({
        booking_id: booking.id,
        position: index + 1,
        first_name: guest.first_name,
        last_name: guest.last_name,
        birth_date: guest.birth_date,
        document_type: guest.document_type,
        document_number: guest.document_number.toUpperCase(),
        nationality: guest.nationality,
      })),
    );
  if (insertError) return { ok: false, error: "server" };

  await admin
    .from("bookings")
    .update({ checkin_completed_at: new Date().toISOString() })
    .eq("id", booking.id);

  // O hóspede principal preenche a ficha do cliente no CRM: nome como no
  // documento, nascimento, nacionalidade, documento e NIF. O email e o
  // telefone só entram se a ficha não os tiver (ou se o email for um
  // reencaminhamento da Booking/Airbnb) — nunca apagam um contacto válido.
  const main = guests[0];
  const { data: current } = await admin
    .from("guests")
    .select("email, phone")
    .eq("id", booking.guest_id)
    .maybeSingle();
  const email = contact_email?.trim().toLowerCase();
  const phone = contact_phone?.trim();
  await admin
    .from("guests")
    .update({
      name: `${main.first_name} ${main.last_name}`.trim(),
      ...(email && emailKind(current?.email ?? null) !== "real"
        ? { email }
        : {}),
      ...(phone && !current?.phone?.trim() ? { phone } : {}),
      birthday: main.birth_date,
      nationality: main.nationality,
      document_type: main.document_type,
      document_number: main.document_number.toUpperCase(),
      // NIF para a fatura, se o hóspede o indicou.
      ...(invoice_tax_number
        ? { tax_number: invoice_tax_number.replace(/\s/g, "").toUpperCase() }
        : {}),
    })
    .eq("id", booking.guest_id);

  revalidatePath("/reservas");
  revalidatePath("/hospedes");
  return { ok: true };
}
