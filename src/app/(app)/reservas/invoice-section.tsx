"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileDown,
  FileText,
  Mail,
  Pencil,
  Undo2,
  XCircle,
} from "lucide-react";
import type { Booking } from "@/lib/bookings";
import type { BookingInvoice } from "@/lib/toconline-config";
import { formatCurrency } from "@/lib/format";
import { formatDateLabel } from "@/lib/date-utils";
import {
  creditInvoiceAction,
  emailInvoiceAction,
  getBookingInvoicing,
  invoicePdfAction,
  issueInvoiceAction,
  saveBookingBillingAction,
  type GuestBilling,
} from "./invoice-actions";

const small =
  "flex min-h-9 items-center gap-1.5 rounded-md border border-border px-3 text-[13px] font-semibold text-ink hover:bg-surface-1 disabled:opacity-60";
const field =
  "min-h-10 w-full rounded-md border border-border bg-canvas px-3 text-[13px] text-ink placeholder:text-ink-subdued focus:border-action focus:outline-none";

// Faturação da reserva no software ativo (TOC Online ou Moloni): emitir fatura, PDF, enviar ao hóspede
// e anular com nota de crédito.
export function InvoiceSection({ booking }: { booking: Booking }) {
  const [data, setData] = useState<{
    configured: boolean;
    providerLabel: string | null;
    invoices: BookingInvoice[];
    billing: GuestBilling | null;
  } | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [editingBilling, setEditingBilling] = useState(false);
  const [confirmCredit, setConfirmCredit] = useState(false);
  const [isPending, startTransition] = useTransition();

  const load = useCallback(async () => {
    const result = await getBookingInvoicing(booking.id);
    if ("error" in result) {
      setMessage({ ok: false, text: result.error });
      return;
    }
    setData(result);
  }, [booking.id]);

  useEffect(() => {
    let cancelled = false;
    void getBookingInvoicing(booking.id).then((result) => {
      if (cancelled) return;
      if ("error" in result) setMessage({ ok: false, text: result.error });
      else setData(result);
    });
    return () => {
      cancelled = true;
    };
  }, [booking.id]);

  function run(
    task: () => Promise<{ error: string } | { success: true; message: string }>,
  ) {
    setMessage(null);
    startTransition(async () => {
      const result = await task();
      setMessage(
        "error" in result
          ? { ok: false, text: result.error }
          : { ok: true, text: result.message },
      );
      await load();
    });
  }

  function openPdf(invoiceId: string) {
    setMessage(null);
    // Abre a janela já (no clique), para o browser não a bloquear.
    const win = window.open("", "_blank");
    startTransition(async () => {
      const result = await invoicePdfAction(invoiceId);
      if ("error" in result) {
        win?.close();
        setMessage({ ok: false, text: result.error });
        return;
      }
      if (win) win.location.href = result.url;
      else window.location.href = result.url;
    });
  }

  if (!data) {
    return (
      <div className="rounded-md border border-border p-4 text-[13px] text-ink-subdued">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <FileText className="h-4 w-4 text-action" />
          Faturação
        </p>
        <p className="mt-2">{message?.text ?? "A carregar…"}</p>
      </div>
    );
  }

  const issued = data.invoices.filter((i) => i.status === "issued");
  const invoice = issued.find((i) => i.kind === "invoice");
  const creditNote = invoice
    ? issued.find((i) => i.kind === "credit_note" && i.parent_id === invoice.id)
    : undefined;
  const lastError = data.invoices.find((i) => i.status === "error");
  const billing = data.billing;
  const canIssue =
    data.configured &&
    !invoice &&
    booking.status !== "cancelada" &&
    booking.total_amount > 0;

  return (
    <div className="rounded-md border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-body font-semibold text-ink">
          <FileText className="h-4 w-4 text-action" strokeWidth={2} />
          Faturação
          {data.providerLabel && (
            <span className="text-[11px] font-normal text-ink-subdued">
              · {data.providerLabel}
            </span>
          )}
        </p>
        {invoice && !creditNote ? (
          <span className="rounded-pill bg-success/15 px-2.5 py-1 text-[12px] font-semibold text-success">
            Faturada · {invoice.document_no ?? invoice.document_type}
          </span>
        ) : creditNote ? (
          <span className="rounded-pill bg-surface-2 px-2.5 py-1 text-[12px] font-semibold text-ink-muted">
            Anulada · {creditNote.document_no ?? "NC"}
          </span>
        ) : (
          <span className="rounded-pill bg-highlight/15 px-2.5 py-1 text-[12px] font-semibold text-highlight-ink">
            Por faturar
          </span>
        )}
      </div>

      {!data.configured ? (
        <p className="mt-3 text-[13px] text-ink-muted">
          Liga a TOC Online ou o Moloni em{" "}
          <Link
            href="/integracoes"
            className="font-semibold text-action hover:underline"
          >
            Integrações → Faturação
          </Link>{" "}
          para emitir faturas a partir daqui.
        </p>
      ) : (
        <>
          {/* Cliente da fatura */}
          <div className="mt-3 rounded-md bg-surface-1 px-3 py-2 text-[12px]">
            {editingBilling ? (
              <BillingForm
                billing={billing}
                pending={isPending}
                onCancel={() => setEditingBilling(false)}
                onSave={(input) =>
                  run(async () => {
                    const result = await saveBookingBillingAction(
                      booking.id,
                      input,
                    );
                    if ("success" in result) setEditingBilling(false);
                    return result;
                  })
                }
              />
            ) : (
              <div className="flex items-start justify-between gap-3">
                <p className="text-ink-muted">
                  <span className="font-semibold text-ink">
                    {booking.guest?.name ?? "Hóspede"}
                  </span>
                  {" · "}
                  {billing?.tax_number ? (
                    <>
                      NIF{" "}
                      <span className="font-mono text-ink">
                        {billing.tax_number}
                      </span>
                    </>
                  ) : (
                    "Consumidor final (sem NIF)"
                  )}
                  {billing?.billing_city ? ` · ${billing.billing_city}` : ""}
                </p>
                {!invoice && (
                  <button
                    type="button"
                    onClick={() => setEditingBilling(true)}
                    className="flex shrink-0 items-center gap-1 font-semibold text-action hover:underline"
                  >
                    <Pencil className="h-3 w-3" />
                    NIF / morada
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Documentos */}
          {issued.length > 0 && (
            <ul className="mt-3 flex flex-col divide-y divide-border rounded-md border border-border">
              {issued.map((doc) => (
                <li
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[12px]"
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    <span className="font-semibold text-ink">
                      {doc.document_no ?? doc.document_type}
                    </span>
                    <span className="text-ink-subdued">
                      {doc.kind === "credit_note"
                        ? "Nota de crédito"
                        : "Fatura"}{" "}
                      · {formatDateLabel(doc.created_at.slice(0, 10))}
                      {doc.emailed_at ? " · enviada" : ""}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="mr-1 font-semibold text-ink">
                      {doc.kind === "credit_note" ? "−" : ""}
                      {formatCurrency(Number(doc.total))}
                    </span>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => openPdf(doc.id)}
                      title="Abrir PDF"
                      aria-label="Abrir PDF"
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-ink-muted hover:text-ink disabled:opacity-60"
                    >
                      <FileDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending || !booking.guest}
                      onClick={() => run(() => emailInvoiceAction(doc.id))}
                      title="Enviar ao hóspede por email"
                      aria-label="Enviar ao hóspede por email"
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-ink-muted hover:text-ink disabled:opacity-60"
                    >
                      <Mail className="h-4 w-4" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {lastError && !invoice && (
            <p className="mt-3 flex items-start gap-1.5 text-[12px] text-error">
              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Última tentativa falhou: {lastError.error}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            {canIssue && (
              <>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    run(() => issueInvoiceAction(booking.id, false))
                  }
                  className="flex min-h-9 items-center gap-1.5 rounded-md bg-action px-3 text-[13px] font-semibold text-on-primary hover:bg-action-hover disabled:opacity-60"
                >
                  <FileText className="h-4 w-4" />
                  {isPending
                    ? "A emitir…"
                    : `Emitir fatura · ${formatCurrency(booking.total_amount)}`}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    run(() => issueInvoiceAction(booking.id, true))
                  }
                  className={small}
                >
                  <Mail className="h-4 w-4" />
                  Emitir e enviar
                </button>
              </>
            )}
            {invoice &&
              !creditNote &&
              (confirmCredit ? (
                <span className="flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
                  Emitir nota de crédito de{" "}
                  {formatCurrency(Number(invoice.total))}?
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      setConfirmCredit(false);
                      run(() => creditInvoiceAction(booking.id));
                    }}
                    className="rounded-md bg-error px-3 py-1.5 font-semibold text-on-primary disabled:opacity-60"
                  >
                    Sim, anular
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCredit(false)}
                    className="rounded-md border border-border px-3 py-1.5 font-semibold text-ink"
                  >
                    Não
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setConfirmCredit(true)}
                  className={small}
                >
                  <Undo2 className="h-4 w-4" />
                  Anular com nota de crédito
                </button>
              ))}
          </div>
          {!invoice && booking.status === "cancelada" && (
            <p className="mt-2 text-[12px] text-ink-subdued">
              Reserva cancelada — não é faturada.
            </p>
          )}
        </>
      )}

      {message && data && (
        <p
          aria-live="polite"
          className={`mt-3 text-[12px] ${message.ok ? "font-semibold text-success" : "text-error"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}

function BillingForm({
  billing,
  pending,
  onSave,
  onCancel,
}: {
  billing: GuestBilling | null;
  pending: boolean;
  onSave: (input: {
    taxNumber: string;
    address: string;
    postcode: string;
    city: string;
    country: string;
  }) => void;
  onCancel: () => void;
}) {
  const [taxNumber, setTaxNumber] = useState(billing?.tax_number ?? "");
  const [address, setAddress] = useState(billing?.billing_address ?? "");
  const [postcode, setPostcode] = useState(billing?.billing_postcode ?? "");
  const [city, setCity] = useState(billing?.billing_city ?? "");
  const [country, setCountry] = useState(billing?.billing_country ?? "PT");

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[1fr_5rem] gap-2">
        <input
          value={taxNumber}
          onChange={(e) => setTaxNumber(e.target.value)}
          placeholder="NIF (vazio = consumidor final)"
          aria-label="NIF"
          className={`${field} font-mono`}
        />
        <input
          value={country}
          onChange={(e) => setCountry(e.target.value.toUpperCase())}
          placeholder="PT"
          aria-label="País (código de 2 letras)"
          maxLength={5}
          className={`${field} font-mono uppercase`}
        />
      </div>
      <input
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        placeholder="Morada"
        aria-label="Morada"
        className={field}
      />
      <div className="grid grid-cols-[7rem_1fr] gap-2">
        <input
          value={postcode}
          onChange={(e) => setPostcode(e.target.value)}
          placeholder="0000-000"
          aria-label="Código postal"
          className={`${field} font-mono`}
        />
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Localidade"
          aria-label="Localidade"
          className={field}
        />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={small}>
          Cancelar
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            onSave({ taxNumber, address, postcode, city, country })
          }
          className="min-h-9 rounded-md bg-action px-3 text-[13px] font-semibold text-on-primary disabled:opacity-60"
        >
          Guardar
        </button>
      </div>
    </div>
  );
}
