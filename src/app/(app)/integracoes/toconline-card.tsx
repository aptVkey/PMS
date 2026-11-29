"use client";

import { useActionState, useState, useTransition } from "react";
import {
  CheckCircle2,
  FileText,
  Link2Off,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  TOC_DOCUMENT_TYPES,
  TOC_DOCUMENT_TYPE_LABELS,
  TOC_PAYMENT_MECHANISMS,
  TOC_PAYMENT_MECHANISM_LABELS,
  TOC_DEFAULT_REDIRECT_URL,
  TOC_VAT_RATES,
  type TocDocumentType,
  type TocPaymentMechanism,
  type TocSettings,
} from "@/lib/toconline-config";
import { formatCurrency } from "@/lib/format";
import {
  disconnectTocOnline,
  loadTocOnlineSeries,
  saveTocOnlineCredentials,
  saveTocOnlineSettings,
  type IntegrationsFormState,
} from "./actions";

const initialState: IntegrationsFormState = undefined;

const inputClasses =
  "min-h-11 w-full rounded-md border border-border bg-canvas px-3 text-body text-ink placeholder:text-ink-subdued focus:border-action focus:outline-none focus:ring-2 focus:ring-action focus:ring-offset-2";
const monoInput = `${inputClasses} font-mono text-[13px] placeholder:font-sans`;
const labelClasses = "text-body font-semibold text-ink";
const hintClasses = "text-[12px] text-ink-subdued";

export type RecentInvoice = {
  id: string;
  provider?: "toconline" | "moloni" | "invoicexpress";
  kind: "invoice" | "credit_note";
  document_no: string | null;
  total: number;
  status: "issued" | "error";
  error: string | null;
  created_at: string;
  booking: { booking_number: number } | null;
};

export function TocOnlineCard({
  clientHint,
  oauthUrl,
  apiUrl,
  redirectUrl,
  settings,
}: {
  clientHint: string | null;
  oauthUrl: string | null;
  apiUrl: string | null;
  redirectUrl: string | null;
  settings: TocSettings;
}) {
  const connected = Boolean(clientHint);
  const [state, formAction, pending] = useActionState(
    saveTocOnlineCredentials,
    initialState,
  );
  const [disconnecting, startDisconnect] = useTransition();
  const [showCredentials, setShowCredentials] = useState(!connected);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 rounded-lg border border-border bg-canvas p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-primary">
              <FileText className="h-5 w-5" strokeWidth={2} />
            </div>
            <div>
              <p className="text-body font-bold text-ink">TOC Online</p>
              <p className="text-[12px] text-ink-subdued">
                Faturação certificada: faturas, faturas-recibo e notas de
                crédito das reservas, comunicadas à AT pela TOC Online.
              </p>
            </div>
          </div>
          {connected ? (
            <span className="flex items-center gap-1.5 rounded-pill bg-success/10 px-3 py-1 text-[12px] font-semibold text-success">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
              Ligado
            </span>
          ) : (
            <span className="rounded-pill bg-surface-1 px-3 py-1 text-[12px] font-semibold text-ink-subdued">
              Não configurado
            </span>
          )}
        </div>

        {connected && (
          <div className="flex flex-col gap-1 rounded-md bg-surface-1 px-4 py-3 text-[12px] text-ink-muted">
            <span>
              Client ID:{" "}
              <span className="font-mono text-ink">{clientHint}</span>
            </span>
            <span>
              API: <span className="font-mono text-ink">{apiUrl}</span>
            </span>
          </div>
        )}

        {!connected && (
          <ol className="flex list-decimal flex-col gap-1 rounded-md bg-surface-1 py-3 pl-8 pr-4 text-[12px] leading-relaxed text-ink-muted">
            <li>
              Entra na TOC Online com a conta de <b>Empresário</b>.
            </li>
            <li>
              Vai a <b>Empresa → Configurações → Dados API</b> e indica-te como
              integrador.
            </li>
            <li>
              Abre o link que chega por email (válido 72 h) e copia para aqui o
              Client ID, o Secret, o endereço OAuth e o endereço da API.
            </li>
          </ol>
        )}

        {connected && !showCredentials ? (
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={disconnecting}
              onClick={() =>
                startDisconnect(async () => void disconnectTocOnline())
              }
              className="flex min-h-11 items-center gap-2 rounded-md border border-border bg-canvas px-4 text-body font-semibold text-error hover:bg-error/5 disabled:opacity-60"
            >
              <Link2Off className="h-4 w-4" strokeWidth={2} />
              {disconnecting ? "A desligar..." : "Desligar"}
            </button>
            <button
              type="button"
              onClick={() => setShowCredentials(true)}
              className="min-h-11 rounded-md border border-border px-4 text-body font-semibold text-ink hover:bg-surface-1"
            >
              Alterar dados da API
            </button>
          </div>
        ) : (
          <form action={formAction} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="tocClientId" className={labelClasses}>
                  Client ID
                </label>
                <input
                  id="tocClientId"
                  name="clientId"
                  autoComplete="off"
                  placeholder={connected ? "Preenche só para substituir" : ""}
                  className={monoInput}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="tocSecret" className={labelClasses}>
                  Client Secret
                </label>
                <input
                  id="tocSecret"
                  name="clientSecret"
                  type="password"
                  autoComplete="off"
                  placeholder={connected ? "Preenche só para substituir" : ""}
                  className={monoInput}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="tocOauth" className={labelClasses}>
                  Endereço OAuth
                </label>
                <input
                  id="tocOauth"
                  name="oauthUrl"
                  defaultValue={oauthUrl ?? ""}
                  placeholder="https://app.toconline.pt/oauth"
                  required
                  className={monoInput}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="tocApi" className={labelClasses}>
                  Endereço da API
                </label>
                <input
                  id="tocApi"
                  name="apiUrl"
                  defaultValue={apiUrl ?? ""}
                  placeholder="https://api.toconline.pt"
                  required
                  className={monoInput}
                />
              </div>
            </div>
            <details className="text-[12px] text-ink-muted">
              <summary className="cursor-pointer font-semibold text-ink">
                Avançado: endereço de retorno
              </summary>
              <input
                name="redirectUrl"
                defaultValue={redirectUrl ?? ""}
                placeholder={TOC_DEFAULT_REDIRECT_URL}
                className={`${monoInput} mt-2`}
              />
              <p className={`${hintClasses} mt-1`}>
                Só se o tiveres mudado na TOC Online. Por omissão, o que a TOC
                Online configura ({TOC_DEFAULT_REDIRECT_URL}).
              </p>
            </details>
            <p className={hintClasses}>
              As chaves são guardadas cifradas e nunca mais são mostradas. Ao
              guardar, a ligação é testada na hora.
            </p>

            {state && "error" in state && (
              <p aria-live="polite" className="text-body text-error">
                {state.error}
              </p>
            )}
            {state && "success" in state && (
              <p
                aria-live="polite"
                className="text-body font-semibold text-success"
              >
                {state.message}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3">
              {connected && (
                <button
                  type="button"
                  onClick={() => setShowCredentials(false)}
                  className="min-h-11 rounded-md border border-border px-4 text-body font-semibold text-ink hover:bg-surface-1"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={pending}
                className="min-h-11 rounded-md bg-action px-4 text-body font-semibold text-on-primary hover:bg-action-hover disabled:opacity-60"
              >
                {pending ? "A testar ligação..." : "Guardar e testar ligação"}
              </button>
            </div>
          </form>
        )}
      </div>

      {connected && <TocSettingsForm settings={settings} />}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-pill transition-colors duration-base ${checked ? "bg-success" : "bg-surface-2"}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-card transition-[left] duration-base ${checked ? "left-[18px]" : "left-0.5"}`}
        />
      </button>
      <span>
        <span className="block text-body font-semibold text-ink">{label}</span>
        <span className={hintClasses}>{hint}</span>
      </span>
    </label>
  );
}

function TocSettingsForm({ settings }: { settings: TocSettings }) {
  const [form, setForm] = useState(settings);
  const [series, setSeries] = useState<{ id: string; prefix: string }[] | null>(
    settings.series_id
      ? [
          {
            id: settings.series_id,
            prefix: settings.series_prefix ?? settings.series_id,
          },
        ]
      : null,
  );
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();
  const [loadingSeries, startSeries] = useTransition();

  const patch = (next: Partial<TocSettings>) =>
    setForm((prev) => ({ ...prev, ...next }));

  function refreshSeries(documentType: TocDocumentType) {
    startSeries(async () => {
      const result = await loadTocOnlineSeries(documentType);
      if ("error" in result) {
        setMessage({ ok: false, text: result.error });
        return;
      }
      setSeries(result.series);
      const keep = result.series.find((s) => s.id === form.series_id);
      const pick = keep ?? result.series[0];
      patch({
        series_id: pick?.id ?? null,
        series_prefix: pick?.prefix ?? null,
      });
    });
  }

  function save() {
    setMessage(null);
    startTransition(async () => {
      const result = await saveTocOnlineSettings({
        document_type: form.document_type,
        series_id: form.series_id,
        series_prefix: form.series_prefix,
        vat_percentage: form.vat_percentage as 6 | 13 | 23,
        item_code: form.item_code,
        payment_mechanism: form.payment_mechanism,
        description: form.description,
        auto_issue: form.auto_issue,
        auto_email: form.auto_email,
        auto_credit_note: form.auto_credit_note,
      });
      setMessage(
        "error" in result
          ? { ok: false, text: result.error }
          : { ok: true, text: "Preferências de faturação guardadas." },
      );
    });
  }

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-border bg-canvas p-5 shadow-card">
      <div>
        <p className="text-body font-bold text-ink">Como faturar as reservas</p>
        <p className={hintClasses}>
          Aplica-se às faturas emitidas a partir da ficha da reserva e à emissão
          automática.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tocType" className={labelClasses}>
            Tipo de documento
          </label>
          <select
            id="tocType"
            value={form.document_type}
            onChange={(e) => {
              const value = e.target.value as TocDocumentType;
              patch({
                document_type: value,
                series_id: null,
                series_prefix: null,
              });
              refreshSeries(value);
            }}
            className={inputClasses}
          >
            {TOC_DOCUMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type} — {TOC_DOCUMENT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tocSeries" className={labelClasses}>
            Série
          </label>
          <div className="flex gap-2">
            <select
              id="tocSeries"
              value={form.series_id ?? ""}
              onChange={(e) => {
                const pick = series?.find((s) => s.id === e.target.value);
                patch({
                  series_id: pick?.id ?? null,
                  series_prefix: pick?.prefix ?? null,
                });
              }}
              className={inputClasses}
            >
              <option value="">Série por omissão da TOC Online</option>
              {(series ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.prefix}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => refreshSeries(form.document_type)}
              disabled={loadingSeries}
              aria-label="Carregar séries da TOC Online"
              title="Carregar séries da TOC Online"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border text-ink-muted hover:text-ink disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${loadingSeries ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tocVat" className={labelClasses}>
            IVA do alojamento
          </label>
          <select
            id="tocVat"
            value={form.vat_percentage}
            onChange={(e) => patch({ vat_percentage: Number(e.target.value) })}
            className={inputClasses}
          >
            {TOC_VAT_RATES.map((rate) => (
              <option key={rate.percentage} value={rate.percentage}>
                {rate.label}
              </option>
            ))}
          </select>
          <p className={hintClasses}>
            Os valores das reservas são tratados como já tendo IVA incluído.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tocPayment" className={labelClasses}>
            Modo de pagamento
          </label>
          <select
            id="tocPayment"
            value={form.payment_mechanism}
            onChange={(e) =>
              patch({
                payment_mechanism: e.target.value as TocPaymentMechanism,
              })
            }
            className={inputClasses}
          >
            {TOC_PAYMENT_MECHANISMS.map((m) => (
              <option key={m} value={m}>
                {TOC_PAYMENT_MECHANISM_LABELS[m]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tocItem" className={labelClasses}>
            Código do serviço (opcional)
          </label>
          <input
            id="tocItem"
            value={form.item_code}
            onChange={(e) => patch({ item_code: e.target.value })}
            placeholder="Ex.: ALOJ"
            className={monoInput}
          />
          <p className={hintClasses}>
            Se tiveres o serviço «Alojamento» criado na TOC Online.
          </p>
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="tocDescription" className={labelClasses}>
            Descrição na fatura
          </label>
          <input
            id="tocDescription"
            value={form.description}
            onChange={(e) => patch({ description: e.target.value })}
            maxLength={200}
            className={inputClasses}
          />
          <p className={hintClasses}>
            Variáveis: {"{alojamento}"} {"{unidade}"} {"{check_in}"}{" "}
            {"{check_out}"} {"{noites}"} {"{reserva}"}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-border pt-4">
        <Toggle
          checked={form.auto_issue}
          onChange={(value) => patch({ auto_issue: value })}
          label="Emitir a fatura automaticamente quando a reserva fica concluída"
          hint="Só para reservas concluídas a partir do momento em que ligares — o histórico antigo nunca é faturado. Regista no separador Automação."
        />
        <Toggle
          checked={form.auto_email}
          onChange={(value) => patch({ auto_email: value })}
          label="Enviar a fatura ao hóspede por email"
          hint="Enviada pela TOC Online para o email da ficha. Os emails reencaminhados pela Booking/Airbnb podem não a entregar."
        />
        <Toggle
          checked={form.auto_credit_note}
          onChange={(value) => patch({ auto_credit_note: value })}
          label="Nota de crédito automática quando uma reserva faturada é cancelada"
          hint="Só atua com a emissão automática ligada; na ficha da reserva podes sempre anular à mão."
        />
      </div>

      {message && (
        <p
          aria-live="polite"
          className={`text-body ${message.ok ? "font-semibold text-success" : "text-error"}`}
        >
          {message.text}
        </p>
      )}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={save}
          disabled={isPending}
          className="min-h-11 rounded-md bg-action px-4 text-body font-semibold text-on-primary hover:bg-action-hover disabled:opacity-60"
        >
          {isPending ? "A guardar..." : "Guardar preferências"}
        </button>
      </div>
    </div>
  );
}

export function RecentInvoices({ recent }: { recent: RecentInvoice[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-canvas p-5 shadow-card">
      <p className="text-body font-bold text-ink">Últimos documentos</p>
      {recent.length === 0 ? (
        <p className={hintClasses}>
          Ainda não foi emitido nenhum documento. Emite a primeira fatura na
          ficha de uma reserva (Reservas → abrir reserva → Faturação).
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {recent.map((doc) => (
            <li
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13px]"
            >
              <span className="flex items-center gap-2">
                {doc.status === "issued" ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <XCircle className="h-4 w-4 text-error" />
                )}
                <span className="font-semibold text-ink">
                  {doc.status === "issued"
                    ? (doc.document_no ??
                      (doc.kind === "credit_note"
                        ? "Nota de crédito"
                        : "Fatura"))
                    : "Falhou"}
                </span>
                {doc.provider && (
                  <span className="rounded-pill bg-surface-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-subdued">
                    {doc.provider === "moloni"
                      ? "Moloni"
                      : doc.provider === "invoicexpress"
                        ? "InvoiceXpress"
                        : "TOC"}
                  </span>
                )}
                {doc.booking && (
                  <span className="text-ink-subdued">
                    · RES-{String(doc.booking.booking_number).padStart(4, "0")}
                  </span>
                )}
              </span>
              <span className="text-ink-muted">
                {doc.status === "issued" ? (
                  <>
                    {doc.kind === "credit_note" ? "−" : ""}
                    {formatCurrency(Number(doc.total))}
                  </>
                ) : (
                  <span className="text-error">{doc.error}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
