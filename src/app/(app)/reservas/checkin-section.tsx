"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, IdCard, MessageCircle } from "lucide-react";
import type { Booking } from "@/lib/bookings";
import type { CheckinGuest } from "@/lib/checkin";
import { whatsappNumber } from "@/lib/crm-metrics";
import { formatDateLabel } from "@/lib/date-utils";
import { loadBrowserSupabase } from "@/lib/supabase/lazy-client";

const DOC_LABEL: Record<string, string> = {
  passaporte: "Passaporte",
  cartao_identificacao: "Cartão de identificação",
};

function age(birthDate: string): number {
  const [y, m, d] = birthDate.split("-").map(Number);
  const now = new Date();
  let years = now.getFullYear() - y;
  if (
    now.getMonth() + 1 < m ||
    (now.getMonth() + 1 === m && now.getDate() < d)
  ) {
    years -= 1;
  }
  return years;
}

// Check-in online na ficha da reserva: link para enviar ao hóspede, estado e
// os dados de cada pessoa registada.
export function CheckinSection({ booking }: { booking: Booking }) {
  const [guests, setGuests] = useState<CheckinGuest[] | null>(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    const id = window.setTimeout(() => setOrigin(window.location.origin), 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadBrowserSupabase()
      .then((supabase) =>
        supabase
          .from("booking_checkin_guests")
          .select("*")
          .eq("booking_id", booking.id)
          .order("position"),
      )
      .then(({ data }) => {
        if (!cancelled) setGuests((data as CheckinGuest[]) ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, [booking.id, booking.checkin_completed_at]);

  if (!booking.checkin_token) return null;

  const link = `${origin}/checkin/${booking.checkin_token}`;
  const firstName = booking.guest?.name?.split(" ")[0] ?? "";
  const message = `Olá ${firstName}! Para agilizar a sua chegada, por favor faça o check-in online / Hi ${firstName}! Please complete your online check-in before arrival: ${link}`;
  const whatsapp = whatsappNumber(booking.guest?.phone ?? null);
  const done = Boolean(booking.checkin_completed_at);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sem acesso à área de transferência: o link continua visível para copiar.
    }
  }

  return (
    <div className="rounded-md border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-body font-semibold text-ink">
          <IdCard className="h-4 w-4 text-action" strokeWidth={2} />
          Check-in online
        </p>
        {done ? (
          <span className="rounded-pill bg-success/15 px-2.5 py-1 text-[12px] font-semibold text-success">
            Preenchido ·{" "}
            {formatDateLabel(booking.checkin_completed_at!.slice(0, 10))}
          </span>
        ) : (
          <span className="rounded-pill bg-highlight/15 px-2.5 py-1 text-[12px] font-semibold text-highlight-ink">
            Por preencher
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          readOnly
          value={origin ? link : ""}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Link do check-in online"
          className="min-h-10 flex-1 rounded-md border border-border bg-surface-1 px-3 font-mono text-[11px] text-ink-muted"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={copy}
            className="flex min-h-10 items-center gap-1.5 rounded-md border border-border px-3 text-[13px] font-semibold text-ink hover:border-action hover:text-action"
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copied ? "Copiado" : "Copiar"}
          </button>
          <a
            href={
              whatsapp
                ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`
                : `https://wa.me/?text=${encodeURIComponent(message)}`
            }
            target="_blank"
            rel="noreferrer"
            title={
              whatsapp
                ? "Enviar por WhatsApp ao hóspede"
                : "Escolher contacto no WhatsApp"
            }
            className="flex min-h-10 items-center gap-1.5 rounded-md border border-border px-3 text-[13px] font-semibold text-success hover:border-success"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            aria-label="Abrir formulário"
            title="Abrir o formulário"
            className="flex min-h-10 w-10 items-center justify-center rounded-md border border-border text-ink-muted hover:text-ink"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      {guests && guests.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-border font-mono text-[10px] uppercase tracking-[0.1em] text-ink-subdued">
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Nome</th>
                <th className="px-3 py-2">Nascimento</th>
                <th className="px-3 py-2">Documento</th>
                <th className="px-3 py-2">Nacionalidade</th>
              </tr>
            </thead>
            <tbody>
              {guests.map((g) => (
                <tr
                  key={g.position}
                  className="border-b border-border last:border-0"
                >
                  <td className="px-3 py-2 font-mono text-ink-subdued">
                    {g.position}
                  </td>
                  <td className="px-3 py-2 font-semibold text-ink">
                    {g.first_name} {g.last_name}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-ink-muted">
                    {formatDateLabel(g.birth_date)}{" "}
                    <span className="text-ink-subdued">
                      ({age(g.birth_date)})
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-ink-muted">
                    {DOC_LABEL[g.document_type] ?? g.document_type}
                    <span className="ml-1.5 font-mono text-ink">
                      {g.document_number}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-ink-muted">{g.nationality}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
