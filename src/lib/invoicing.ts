import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatBookingCode } from "@/lib/bookings";
import { diffDaysISO } from "@/lib/date-utils";
import { emailKind } from "@/lib/crm-metrics";
import { SITE } from "@/lib/site";
import { createResendClient } from "@/lib/resend";
import { renderBrandedEmail } from "@/lib/email-layout";
import {
  createTocCreditNote,
  createTocInvoice,
  emailTocDocument,
  loadTocConfig,
  tocDocumentPdfUrl,
  type InvoiceInput,
} from "@/lib/toconline";
import {
  createMoloniCreditNote,
  createMoloniInvoice,
  loadMoloniConfig,
  moloniDocumentPdfUrl,
} from "@/lib/moloni";
import {
  createIxCreditNote,
  createIxInvoice,
  emailIxDocument,
  ixDocumentPdfUrl,
  loadIxConfig,
} from "@/lib/invoicexpress";
import {
  INVOICING_PROVIDER_LABELS,
  type InvoicingProviderKey,
} from "@/lib/moloni-config";

// Faturação das reservas: emissão, nota de crédito, PDF, envio por email e
// emissão automática — no software de faturação ativo (TOC Online ou
// Moloni). Corre sempre no servidor com a chave de serviço; as permissões
// são verificadas antes, nas server actions.

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;
type Result = { success: true; message: string } | { error: string };
type Outcome<T> =
  { success: true; data: T } | { success: false; error: string };

// Preferências comuns aos dois softwares.
type CommonSettings = {
  document_type: string;
  auto_issue: boolean;
  auto_issue_since: string | null;
  auto_email: boolean;
  auto_credit_note: boolean;
};

type Provider = {
  key: InvoicingProviderKey;
  settings: CommonSettings;
  createInvoice(
    input: InvoiceInput,
  ): Promise<
    Outcome<{ id: string; documentNo: string | null; documentType: string }>
  >;
  createCreditNote(
    input: InvoiceInput,
    parent: { id: string; documentNo: string | null },
  ): Promise<Outcome<{ id: string; documentNo: string | null }>>;
  pdfUrl(id: string): Promise<Outcome<string>>;
  // Envio pelo próprio software (se suportar); senão usa-se o Resend.
  email?(id: string, to: string, subject: string): Promise<Outcome<true>>;
};

export async function loadProvider(
  key: InvoicingProviderKey,
): Promise<Provider | null> {
  if (key === "invoicexpress") {
    const config = await loadIxConfig();
    if (!config) return null;
    return {
      key,
      settings: config.settings,
      createInvoice: (input) => createIxInvoice(config, input),
      createCreditNote: (input, parent) =>
        createIxCreditNote(config, input, parent.id),
      pdfUrl: (id) => ixDocumentPdfUrl(config, id),
      email: (id, to, subject) => emailIxDocument(config, id, to, subject),
    };
  }
  if (key === "moloni") {
    const config = await loadMoloniConfig();
    if (!config?.companyId) return null;
    return {
      key,
      settings: config.settings,
      createInvoice: (input) => createMoloniInvoice(config, input),
      createCreditNote: (input, parent) =>
        createMoloniCreditNote(config, input, parent.id),
      pdfUrl: (id) => moloniDocumentPdfUrl(config, id),
    };
  }
  const config = await loadTocConfig();
  if (!config) return null;
  return {
    key,
    settings: config.settings,
    createInvoice: (input) => createTocInvoice(config, input),
    createCreditNote: (input, parent) =>
      createTocCreditNote(config, input, {
        tocId: parent.id,
        documentNo: parent.documentNo,
      }),
    pdfUrl: (id) => tocDocumentPdfUrl(config, id),
    email: (id, to, subject) =>
      emailTocDocument(config, id, to, subject, SITE.name),
  };
}

export async function activeProviderKey(): Promise<InvoicingProviderKey | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data } = await admin
    .from("integration_settings")
    .select("invoicing_provider")
    .eq("id", true)
    .maybeSingle();
  return (data?.invoicing_provider as InvoicingProviderKey | null) ?? null;
}

export async function loadActiveProvider(): Promise<Provider | null> {
  const key = await activeProviderKey();
  return key ? loadProvider(key) : null;
}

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
  provider: InvoicingProviderKey,
  booking: BookingForInvoice,
  kind: "invoice" | "credit_note",
  documentType: string,
  error: string,
  userId: string | null,
) {
  await admin.from("booking_invoices").insert({
    booking_id: booking.id,
    provider,
    kind,
    document_type: documentType,
    total: booking.total_amount,
    status: "error",
    error,
    created_by: userId,
  });
}

// Envio por email pelo Resend da app, com o link do PDF (para softwares que
// não enviam pela própria API, como o Moloni).
async function emailViaResend(
  admin: Admin,
  to: string,
  subject: string,
  label: string,
  pdfUrl: string,
): Promise<Outcome<true>> {
  const [{ data: settings }, resend] = await Promise.all([
    admin
      .from("integration_settings")
      .select("resend_from_email, resend_from_name, app_url")
      .eq("id", true)
      .maybeSingle(),
    createResendClient(),
  ]);
  if (!resend || !settings?.resend_from_email) {
    return {
      success: false,
      error:
        "Para enviar por email configura o Resend em Integrações → Comunicação (ou envia o PDF à mão).",
    };
  }
  const result = await resend.emails.send({
    from: settings.resend_from_name
      ? `${settings.resend_from_name} <${settings.resend_from_email}>`
      : settings.resend_from_email,
    to,
    subject,
    html: renderBrandedEmail({
      preheader: `${label} da sua estadia`,
      baseUrl: settings.app_url ?? "",
      contentHtml: `<p class="eyebrow">${label}</p>
<h1>A sua ${label.toLowerCase()}.</h1>
<p>Obrigado pela sua estadia. Pode consultar e descarregar o documento no botão abaixo.</p>
<a class="btn" href="${pdfUrl}">Abrir ${label.toLowerCase()} (PDF)</a>
<hr>
<p class="en">English</p>
<p>Thank you for staying with us. You can view and download your document using the button above.</p>`,
    }),
  });
  return result.error
    ? { success: false, error: "O envio do email falhou." }
    : { success: true, data: true };
}

export async function sendInvoiceEmail(
  admin: Admin,
  invoiceId: string,
): Promise<Result> {
  const { data: invoice } = await admin
    .from("booking_invoices")
    .select(
      "id, provider, toc_document_id, document_no, kind, booking:bookings(booking_number, guest:guests(email))",
    )
    .eq("id", invoiceId)
    .maybeSingle();
  const row = invoice as unknown as {
    id: string;
    provider: InvoicingProviderKey;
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
  const provider = await loadProvider(row.provider);
  if (!provider) {
    return {
      error: `O ${INVOICING_PROVIDER_LABELS[row.provider]} não está ligado.`,
    };
  }

  const label = row.kind === "credit_note" ? "Nota de crédito" : "Fatura";
  const subject = `${label} ${row.document_no ?? ""} · ${SITE.name}`.replace(
    "  ",
    " ",
  );
  let sent: Outcome<true>;
  if (provider.email) {
    sent = await provider.email(row.toc_document_id, email, subject);
  } else {
    const pdf = await provider.pdfUrl(row.toc_document_id);
    sent = pdf.success
      ? await emailViaResend(admin, email, subject, label, pdf.data)
      : pdf;
  }
  if (!sent.success) return { error: sent.error };

  await admin
    .from("booking_invoices")
    .update({ emailed_at: new Date().toISOString() })
    .eq("id", row.id);
  return { success: true, message: `Enviado para ${email}.` };
}

export async function invoicePdfUrl(
  invoiceId: string,
): Promise<Outcome<string>> {
  const admin = createAdminClient();
  if (!admin)
    return { success: false, error: "Sem acesso ao servidor de dados." };
  const { data } = await admin
    .from("booking_invoices")
    .select("provider, toc_document_id")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!data?.toc_document_id)
    return { success: false, error: "Documento não encontrado." };
  const provider = await loadProvider(data.provider as InvoicingProviderKey);
  if (!provider)
    return {
      success: false,
      error: "O software de faturação não está ligado.",
    };
  return provider.pdfUrl(data.toc_document_id);
}

export async function issueBookingInvoice(
  bookingId: string,
  userId: string | null,
  options: { sendEmail?: boolean } = {},
): Promise<Result> {
  const admin = createAdminClient();
  const provider = await loadActiveProvider();
  if (!admin || !provider) {
    return {
      error: "Liga um software de faturação em Integrações → Faturação.",
    };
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

  // Chave única desta emissão: muda se a reserva voltar a ser faturada
  // depois de uma nota de crédito.
  const { count: creditedBefore } = await admin
    .from("booking_invoices")
    .select("id", { count: "exact", head: true })
    .eq("booking_id", booking.id)
    .eq("kind", "credit_note")
    .eq("status", "issued");
  const result = await provider.createInvoice({
    ...invoiceInput(booking),
    idempotencyKey: `${booking.id}-${creditedBefore ?? 0}`,
  });
  if (!result.success) {
    await recordFailure(
      admin,
      provider.key,
      booking,
      "invoice",
      provider.settings.document_type,
      result.error,
      userId,
    );
    return { error: result.error };
  }

  const { data: saved, error } = await admin
    .from("booking_invoices")
    .insert({
      booking_id: booking.id,
      provider: provider.key,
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
      error: `Fatura ${result.data.documentNo ?? ""} emitida no ${INVOICING_PROVIDER_LABELS[provider.key]}, mas não ficou registada aqui. Não voltes a emitir — contacta o suporte.`,
    };
  }

  let message = `Fatura ${result.data.documentNo ?? ""} emitida.`.replace(
    "  ",
    " ",
  );
  const shouldEmail = options.sendEmail ?? provider.settings.auto_email;
  if (shouldEmail && emailKind(booking.guest?.email ?? null) !== "none") {
    const sent = await sendInvoiceEmail(admin, saved.id);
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
  if (!admin) return { error: "Sem acesso ao servidor de dados." };
  const booking = await loadBooking(admin, bookingId);
  if (!booking) return { error: "Reserva não encontrada." };

  const { data: invoices } = await admin
    .from("booking_invoices")
    .select(
      "id, provider, kind, status, toc_document_id, document_no, parent_id",
    )
    .eq("booking_id", booking.id)
    .eq("status", "issued");
  const list = (invoices ?? []) as {
    id: string;
    provider: InvoicingProviderKey;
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

  // A nota de crédito sai sempre do mesmo software da fatura.
  const provider = await loadProvider(invoice.provider);
  if (!provider) {
    return {
      error: `A fatura foi emitida no ${INVOICING_PROVIDER_LABELS[invoice.provider]}, que não está ligado.`,
    };
  }
  const result = await provider.createCreditNote(invoiceInput(booking), {
    id: invoice.toc_document_id,
    documentNo: invoice.document_no,
  });
  if (!result.success) {
    await recordFailure(
      admin,
      provider.key,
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
    provider: provider.key,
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
  const provider = await loadActiveProvider();
  if (!admin || !provider || !provider.settings.auto_issue) return null;
  const since = provider.settings.auto_issue_since;
  if (!since) return null;

  const summary = { issued: 0, credited: 0, failed: 0, errors: [] as string[] };
  const oldestCheckout = new Date(new Date(since).getTime() - 7 * 86_400_000)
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

  if (provider.settings.auto_credit_note && issuedInvoice.size > 0) {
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
