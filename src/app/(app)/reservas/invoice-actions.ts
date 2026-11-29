"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionPermissions, requirePermission } from "@/lib/permissions";
import {
  isValidPortugueseNif,
  loadTocConfig,
  tocDocumentPdfUrl,
} from "@/lib/toconline";
import {
  creditBookingInvoice,
  issueBookingInvoice,
  sendInvoiceEmail,
} from "@/lib/invoicing";
import type { BookingInvoice } from "@/lib/toconline-config";

type Result = { error: string } | { success: true; message: string };

export type GuestBilling = {
  tax_number: string | null;
  billing_address: string | null;
  billing_postcode: string | null;
  billing_city: string | null;
  billing_country: string | null;
};

// Estado da faturação de uma reserva (para a secção na ficha).
export async function getBookingInvoicing(bookingId: string): Promise<
  | { error: string }
  | {
      configured: boolean;
      invoices: BookingInvoice[];
      billing: GuestBilling | null;
    }
> {
  const denied = await requirePermission("reservas", "caixa");
  if (denied) return denied;
  if (!z.uuid().safeParse(bookingId).success)
    return { error: "Reserva inválida." };

  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };
  const [config, { data: invoices }, { data: booking }] = await Promise.all([
    loadTocConfig(),
    admin
      .from("booking_invoices")
      .select("*")
      .eq("booking_id", bookingId)
      .order("created_at", { ascending: false }),
    admin
      .from("bookings")
      .select(
        "guest:guests(tax_number, billing_address, billing_postcode, billing_city, billing_country)",
      )
      .eq("id", bookingId)
      .maybeSingle(),
  ]);
  return {
    configured: Boolean(config),
    invoices: (invoices as BookingInvoice[]) ?? [],
    billing:
      (booking as unknown as { guest: GuestBilling | null } | null)?.guest ??
      null,
  };
}

function refresh() {
  revalidatePath("/reservas");
  revalidatePath("/integracoes");
}

export async function issueInvoiceAction(
  bookingId: string,
  sendEmail: boolean,
): Promise<Result> {
  const denied = await requirePermission("reservas", "caixa");
  if (denied) return denied;
  if (!z.uuid().safeParse(bookingId).success)
    return { error: "Reserva inválida." };
  const { userId } = await getSessionPermissions();
  const result = await issueBookingInvoice(bookingId, userId, {
    sendEmail: sendEmail === true,
  });
  refresh();
  return result;
}

export async function creditInvoiceAction(bookingId: string): Promise<Result> {
  const denied = await requirePermission("reservas", "caixa");
  if (denied) return denied;
  if (!z.uuid().safeParse(bookingId).success)
    return { error: "Reserva inválida." };
  const { userId } = await getSessionPermissions();
  const result = await creditBookingInvoice(bookingId, userId);
  refresh();
  return result;
}

export async function invoicePdfAction(
  invoiceId: string,
): Promise<{ error: string } | { success: true; url: string }> {
  const denied = await requirePermission("reservas", "caixa");
  if (denied) return denied;
  if (!z.uuid().safeParse(invoiceId).success)
    return { error: "Documento inválido." };
  const admin = createAdminClient();
  const config = await loadTocConfig();
  if (!admin || !config) return { error: "A TOC Online não está configurada." };
  const { data } = await admin
    .from("booking_invoices")
    .select("toc_document_id")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!data?.toc_document_id) return { error: "Documento não encontrado." };
  const result = await tocDocumentPdfUrl(config, data.toc_document_id);
  return result.success
    ? { success: true, url: result.data }
    : { error: result.error };
}

export async function emailInvoiceAction(invoiceId: string): Promise<Result> {
  const denied = await requirePermission("reservas", "caixa");
  if (denied) return denied;
  if (!z.uuid().safeParse(invoiceId).success)
    return { error: "Documento inválido." };
  const admin = createAdminClient();
  const config = await loadTocConfig();
  if (!admin || !config) return { error: "A TOC Online não está configurada." };
  const result = await sendInvoiceEmail(admin, config, invoiceId);
  refresh();
  return result;
}

const BillingSchema = z.object({
  taxNumber: z.string().trim().max(30),
  address: z.string().trim().max(200),
  postcode: z.string().trim().max(20),
  city: z.string().trim().max(80),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}(-[A-Z]{2})?$/, {
      error: "País: código de 2 letras (ex.: PT, FR).",
    })
    .or(z.literal("")),
});

// Dados de faturação do hóspede da reserva (NIF e morada).
export async function saveBookingBillingAction(
  bookingId: string,
  input: z.input<typeof BillingSchema>,
): Promise<Result> {
  const denied = await requirePermission("reservas", "hospedes");
  if (denied) return denied;
  const parsed = BillingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }
  const d = parsed.data;
  const country = d.country || "PT";
  const nif = d.taxNumber.replace(/\s/g, "");
  if (nif && country.startsWith("PT") && !isValidPortugueseNif(nif)) {
    return { error: "O NIF português não é válido." };
  }
  if (
    d.postcode &&
    country.startsWith("PT") &&
    !/^\d{4}-\d{3}$/.test(d.postcode)
  ) {
    return { error: "Código postal no formato 0000-000." };
  }

  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };
  const { data: booking } = await admin
    .from("bookings")
    .select("guest_id")
    .eq("id", bookingId)
    .maybeSingle();
  if (!booking?.guest_id) return { error: "Reserva sem hóspede." };

  const { error } = await admin
    .from("guests")
    .update({
      tax_number: nif || null,
      billing_address: d.address || null,
      billing_postcode: d.postcode || null,
      billing_city: d.city || null,
      billing_country: d.country || null,
    })
    .eq("id", booking.guest_id);
  if (error) return { error: "Não foi possível guardar. Tenta novamente." };
  revalidatePath("/hospedes");
  return { success: true, message: "Dados de faturação guardados." };
}
