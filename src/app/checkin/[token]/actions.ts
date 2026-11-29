"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkinSubmissionSchema } from "@/lib/checkin";
import { todayISO } from "@/lib/date-utils";

export type CheckinResult =
  { ok: true } | { ok: false; error: "invalid" | "closed" | "server" };

// Formulário público: valida tudo no servidor e só escreve na reserva a que
// o token pertence. A chave de serviço nunca sai do servidor.
export async function submitCheckin(input: unknown): Promise<CheckinResult> {
  const parsed = checkinSubmissionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { token, guests, invoice_tax_number } = parsed.data;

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

  // O hóspede principal enriquece a ficha do cliente no CRM.
  const main = guests[0];
  await admin
    .from("guests")
    .update({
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
