import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatBookingCode } from "@/lib/bookings";
import { diffDaysISO } from "@/lib/date-utils";
import { emailKind } from "@/lib/crm-metrics";
import { SITE } from "@/lib/site";
import {
  createTocCreditNote,
  createTocInvoice,
  emailTocDocument,
  loadTocConfig,
  type InvoiceInput,
  type TocConfig,
} from "@/lib/toconline";

// Faturação das reservas na TOC Online: emissão, nota de crédito, envio por
// email e emissão automática. Corre sempre no servidor com a chave de
// serviço — as permissões são verificadas antes, nas server actions.

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;
type Result = { success: true; message: string } | { error: string };

type BookingForInvoice = {
  id: string;
  booking_number: number;
  check_in: string;
  check_out: string;
  status: string;
  total_amount: number;
  guest: {
    id: string;
    name: string;
    email: string | null;
    tax_number: string | null;
    billing_address: string | null;
    billing_postcode: string | null;
    billing_city: string | null;
    billing_country: string | null;
  } | null;
  room: { name: string; property: { name: string } | null } | null;
};

async function loadBooking(
  admin: Admin,
  bookingId: string,
): Promise<BookingForInvoice | null> {
  const { data } = await admin
    .from("bookings")
    .select(
      "id, booking_number, check_in, check_out, status, total_amount, guest:guests(id, name, email, tax_number, billing_address, billing_postcode, billing_city, billing_country), room:rooms(name, property:properties(name))",
    )
    .eq("id", bookingId)
    .maybeSingle();
  return (data as unknown as BookingForInvoice) ?? null;
}

function invoiceInput(booking: BookingForInvoice): InvoiceInput {
  return {
    bookingCode: formatBookingCode(booking.booking_number),
    propertyName: booking.room?.property?.name ?? booking.room?.name ?? "",
    roomName: booking.room?.name ?? "",
    checkIn: booking.check_in,
    checkOut: booking.check_out,
    nights: Math.max(1, diffDaysISO(booking.check_in, booking.check_out)),
    total: Number(booking.total_amount),
    customer: {
      name: booking.guest?.name ?? "Consumidor final",
      taxNumber: booking.guest?.tax_number ?? null,
      address: booking.guest?.billing_address ?? null,
      postcode: booking.guest?.billing_postcode ?? null,
      city: booking.guest?.billing_city ?? null,
      country: booking.guest?.billing_country ?? null,
    },
  };
}

async function recordFailure(
  admin: Admin,
  booking: BookingForInvoice,
  kind: "invoice" | "credit_note",
  documentType: string,
  error: string,
  userId: string | null,
) {
  await admin.from("booking_invoices").insert({
    booking_id: booking.id,
    kind,
    document_type: documentType,
    total: booking.total_amount,
    status: "error",
    error,
    created_by: userId,
  });
}

export async function sendInvoiceEmail(
  admin: Admin,
  config: TocConfig,
  invoiceId: string,
): Promise<Result> {
  const { data: invoice } = await admin
    .from("booking_invoices")
    .select(
      "id, toc_document_id, document_no, kind, booking:bookings(booking_number, guest:guests(email))",
    )
    .eq("id", invoiceId)
    .maybeSingle();
  const row = invoice as unknown as {
    id: string;
    toc_document_id: string | null;
    document_no: string | null;
    kind: string;
    booking: { booking_number: number; guest: { email: string | null } | null };
  } | null;
  if (!row?.toc_document_id) return { error: "Documento não encontrado." };
  const email = row.booking.guest?.email;
  if (!email || emailKind(email) === "none") {
    return { error: "O hóspede não tem email na ficha." };
  }

  const label = row.kind === "credit_note" ? "Nota de crédito" : "Fatura";
  const result = await emailTocDocument(
    config,
    row.toc_document_id,
    email,
    `${label} ${row.document_no ?? ""} · ${SITE.name}`.trim(),
    SITE.name,
  );
  if (!result.success) return { error: result.error };

  await admin
    .from("booking_invoices")
    .update({ emailed_at: new Date().toISOString() })
    .eq("id", row.id);
  return { success: true, message: `Enviado para ${email}.` };
}

export async function issueBookingInvoice(
  bookingId: string,
  userId: string | null,
  options: { sendEmail?: boolean } = {},
): Promise<Result> {
  const admin = createAdminClient();
  const config = await loadTocConfig();
  if (!admin || !config) {
    return { error: "A TOC Online não está configurada em Integrações." };
  }

  const booking = await loadBooking(admin, bookingId);
  if (!booking) return { error: "Reserva não encontrada." };
  if (booking.status === "cancelada") {
    return { error: "Não se fatura uma reserva cancelada." };
  }
  if (!(Number(booking.total_amount) > 0)) {
    return { error: "A reserva não tem valor para faturar." };
  }

  const { data: existing } = await admin
    .from("booking_invoices")
    .select("id")
    .eq("booking_id", booking.id)
    .eq("kind", "invoice")
    .eq("status", "issued")
    .maybeSingle();
  if (existing) return { error: "Esta reserva já tem fatura emitida." };

  const result = await createTocInvoice(config, invoiceInput(booking));
  if (!result.success) {
    await recordFailure(
      admin,
      booking,
      "invoice",
      config.settings.document_type,
      result.error,
      userId,
    );
    return { error: result.error };
  }

  const { data: saved, error } = await admin
    .from("booking_invoices")
    .insert({
      booking_id: booking.id,
      kind: "invoice",
      document_type: result.data.documentType,
      toc_document_id: result.data.id,
      document_no: result.data.documentNo,
      total: booking.total_amount,
      status: "issued",
      created_by: userId,
    })
    .select("id")
    .single();
  if (error || !saved) {
    return {
      error: `Fatura ${result.data.documentNo ?? ""} emitida na TOC Online, mas não ficou registada aqui. Não voltes a emitir — contacta o suporte.`,
    };
  }

  let message = `Fatura ${result.data.documentNo ?? ""} emitida.`.replace(
    "  ",
    " ",
  );
  const shouldEmail = options.sendEmail ?? config.settings.auto_email;
  if (shouldEmail && emailKind(booking.guest?.email ?? null) !== "none") {
    const sent = await sendInvoiceEmail(admin, config, saved.id);
    message +=
      "success" in sent ? ` ${sent.message}` : ` (Email: ${sent.error})`;
  }
  return { success: true, message };
}

export async function creditBookingInvoice(
  bookingId: string,
  userId: string | null,
): Promise<Result> {
  const admin = createAdminClient();
  const config = await loadTocConfig();
  if (!admin || !config) {
    return { error: "A TOC Online não está configurada em Integrações." };
  }
  const booking = await loadBooking(admin, bookingId);
  if (!booking) return { error: "Reserva não encontrada." };

  const { data: invoices } = await admin
    .from("booking_invoices")
    .select("id, kind, status, toc_document_id, document_no, parent_id")
    .eq("booking_id", booking.id)
    .eq("status", "issued");
  const list = (invoices ?? []) as {
    id: string;
    kind: string;
    toc_document_id: string | null;
    document_no: string | null;
    parent_id: string | null;
  }[];
  const invoice = list.find((row) => row.kind === "invoice");
  if (!invoice?.toc_document_id) {
    return { error: "Esta reserva não tem fatura para anular." };
  }
  if (
    list.some(
      (row) => row.kind === "credit_note" && row.parent_id === invoice.id,
    )
  ) {
    return { error: "Esta fatura já foi anulada com nota de crédito." };
  }

  const result = await createTocCreditNote(config, invoiceInput(booking), {
    tocId: invoice.toc_document_id,
    documentNo: invoice.document_no,
  });
  if (!result.success) {
    await recordFailure(
      admin,
      booking,
      "credit_note",
      "NC",
      result.error,
      userId,
    );
    return { error: result.error };
  }
  await admin.from("booking_invoices").insert({
    booking_id: booking.id,
    kind: "credit_note",
    document_type: "NC",
    toc_document_id: result.data.id,
    document_no: result.data.documentNo,
    total: booking.total_amount,
    status: "issued",
    parent_id: invoice.id,
    created_by: userId,
  });
  return {
    success: true,
    message: `Nota de crédito ${result.data.documentNo ?? ""} emitida.`,
  };
}

// Emissão automática (chamada pelo agendamento a cada 10 min): fatura as
// reservas concluídas depois de a opção ser ligada e emite notas de crédito
// para faturas de reservas entretanto canceladas.
export async function runAutoInvoicing(): Promise<{
  issued: number;
  credited: number;
  failed: number;
  errors: string[];
} | null> {
  const admin = createAdminClient();
  const config = await loadTocConfig();
  if (!admin || !config || !config.settings.auto_issue) return null;
  const since = config.settings.auto_issue_since;
  if (!since) return null;

  const summary = { issued: 0, credited: 0, failed: 0, errors: [] as string[] };
  const sinceDate = new Date(since);
  const oldestCheckout = new Date(sinceDate.getTime() - 7 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const retryAfter = new Date(Date.now() - 6 * 3_600_000).toISOString();

  const [{ data: concluded }, { data: invoiced }, { data: recentErrors }] =
    await Promise.all([
      admin
        .from("bookings")
        .select("id")
        .eq("status", "concluida")
        .gt("total_amount", 0)
        .gte("updated_at", since)
        .gte("check_out", oldestCheckout)
        .limit(200),
      admin
        .from("booking_invoices")
        .select("booking_id, kind, parent_id, id")
        .eq("status", "issued"),
      admin
        .from("booking_invoices")
        .select("booking_id")
        .eq("status", "error")
        .gte("created_at", retryAfter),
    ]);

  const issuedInvoice = new Map<string, string>();
  const credited = new Set<string>();
  for (const row of (invoiced ?? []) as {
    booking_id: string;
    kind: string;
    parent_id: string | null;
    id: string;
  }[]) {
    if (row.kind === "invoice") issuedInvoice.set(row.booking_id, row.id);
    if (row.kind === "credit_note" && row.parent_id)
      credited.add(row.parent_id);
  }
  const failedRecently = new Set(
    ((recentErrors ?? []) as { booking_id: string }[]).map((r) => r.booking_id),
  );

  // Até 20 por corrida, para não exceder o tempo do pedido.
  const toIssue = ((concluded ?? []) as { id: string }[])
    .filter((b) => !issuedInvoice.has(b.id) && !failedRecently.has(b.id))
    .slice(0, 20);
  for (const booking of toIssue) {
    const result = await issueBookingInvoice(booking.id, null);
    if ("success" in result) summary.issued += 1;
    else {
      summary.failed += 1;
      summary.errors.push(result.error);
    }
  }

  if (config.settings.auto_credit_note && issuedInvoice.size > 0) {
    const { data: cancelled } = await admin
      .from("bookings")
      .select("id")
      .eq("status", "cancelada")
      .in("id", Array.from(issuedInvoice.keys()));
    for (const booking of (cancelled ?? []) as { id: string }[]) {
      const invoiceId = issuedInvoice.get(booking.id);
      if (
        !invoiceId ||
        credited.has(invoiceId) ||
        failedRecently.has(booking.id)
      ) {
        continue;
      }
      const result = await creditBookingInvoice(booking.id, null);
      if ("success" in result) summary.credited += 1;
      else {
        summary.failed += 1;
        summary.errors.push(result.error);
      }
    }
  }

  return summary;
}
