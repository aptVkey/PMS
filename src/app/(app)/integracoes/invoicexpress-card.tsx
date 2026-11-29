"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { CheckCircle2, FileText, Link2Off } from "lucide-react";
import {
  IX_DOCUMENT_TYPES,
  IX_DOCUMENT_TYPE_LABELS,
  type IxDocumentType,
  type IxOptions,
  type IxSettings,
} from "@/lib/invoicexpress-config";
import {
  disconnectInvoiceXpress,
  loadInvoiceXpressOptions,
  saveInvoiceXpressKey,
  saveInvoiceXpressSettings,
  type IntegrationsFormState,
} from "./actions";

const initialState: IntegrationsFormState = undefined;
const inputClasses =
  "min-h-11 w-full rounded-md border border-border bg-canvas px-3 text-body text-ink placeholder:text-ink-subdued focus:border-action focus:outline-none focus:ring-2 focus:ring-action focus:ring-offset-2";
const labelClasses = "text-body font-semibold text-ink";
const hintClasses = "text-[12px] text-ink-subdued";
const primary =
  "flex min-h-11 items-center justify-center gap-2 rounded-md bg-action px-4 text-body font-semibold text-on-primary hover:bg-action-hover disabled:opacity-60";
const secondary =
  "flex min-h-11 items-center justify-center gap-2 rounded-md border border-border px-4 text-body font-semibold text-ink hover:bg-surface-1 disabled:opacity-60";

export function InvoiceXpressCard({
  keyHint,
  settings,
}: {
  keyHint: string | null;
  settings: IxSettings;
}) {
  const connected = Boolean(keyHint);
  const [state, formAction, pending] = useActionState(
    saveInvoiceXpressKey,
    initialState,
  );
  const [disconnecting, startDisconnect] = useTransition();
  const [changing, setChanging] = useState(!connected);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 rounded-lg border border-border bg-canvas p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-primary">
              <FileText className="h-5 w-5" strokeWidth={2} />
            </div>
            <div>
              <p className="text-body font-bold text-ink">InvoiceXpress</p>
              <p className="text-[12px] text-ink-subdued">
                Faturação certificada: faturas, faturas-recibo e notas de
                crédito das reservas, comunicadas à AT pela InvoiceXpress.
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
          <div className="rounded-md bg-surface-1 px-4 py-3 text-[12px] text-ink-muted">
            Chave de API: <span className="font-mono text-ink">{keyHint}</span>
          </div>
        )}

        {changing ? (
          <form action={formAction} className="flex flex-col gap-4">
            {!connected && (
              <ol className="flex list-decimal flex-col gap-1 rounded-md bg-surface-1 py-3 pl-8 pr-4 text-[12px] leading-relaxed text-ink-muted">
                <li>
                  Na InvoiceXpress, abre <b>Definições → API</b> (ou a tua conta
                  → Integrações).
                </li>
                <li>
                  Copia a <b>chave de API</b> e cola-a aqui.
                </li>
                <li>
                  Ao guardar, a ligação é testada e a série e a taxa de 6% ficam
                  pré-escolhidas.
                </li>
              </ol>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ixKey" className={labelClasses}>
                Chave de API
              </label>
              <input
                id="ixKey"
                name="apiKey"
                type="password"
                autoComplete="off"
                required
                placeholder={connected ? "Nova chave" : ""}
                className={`${inputClasses} font-mono text-[13px]`}
              />
              <p className={hintClasses}>
                Guardada cifrada e nunca mais mostrada.
              </p>
            </div>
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
                  onClick={() => setChanging(false)}
                  className={secondary}
                >
                  Cancelar
                </button>
              )}
              <button type="submit" disabled={pending} className={primary}>
                {pending ? "A testar ligação..." : "Guardar e testar ligação"}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={disconnecting}
              onClick={() =>
                startDisconnect(async () => void disconnectInvoiceXpress())
              }
              className={`${secondary} text-error hover:bg-error/5`}
            >
              <Link2Off className="h-4 w-4" />
              {disconnecting ? "A desligar..." : "Desligar"}
            </button>
            <button
              type="button"
              onClick={() => setChanging(true)}
              className={secondary}
            >
              Alterar chave
            </button>
          </div>
        )}
      </div>

      {connected && <IxSettingsForm settings={settings} />}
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

function IxSettingsForm({ settings }: { settings: IxSettings }) {
  const [form, setForm] = useState(settings);
  const [options, setOptions] = useState<IxOptions | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();
  const patch = (next: Partial<IxSettings>) =>
    setForm((prev) => ({ ...prev, ...next }));

  useEffect(() => {
    let cancelled = false;
    void loadInvoiceXpressOptions().then((result) => {
      if (cancelled) return;
      if ("error" in result) setMessage({ ok: false, text: result.error });
      else setOptions(result.options);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function save() {
    setMessage(null);
    startTransition(async () => {
      const result = await saveInvoiceXpressSettings({
        document_type: form.document_type,
        sequence_id: form.sequence_id,
        sequence_name: form.sequence_name,
        tax_name: form.tax_name,
        vat_percentage: form.vat_percentage,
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
          As séries e as taxas vêm da tua conta InvoiceXpress. Sem NIF, a fatura
          sai para Consumidor Final.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ixType" className={labelClasses}>
            Tipo de documento
          </label>
          <select
            id="ixType"
            value={form.document_type}
            onChange={(e) =>
              patch({ document_type: e.target.value as IxDocumentType })
            }
            className={inputClasses}
          >
            {IX_DOCUMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type} — {IX_DOCUMENT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ixSeq" className={labelClasses}>
            Série
          </label>
          <select
            id="ixSeq"
            value={form.sequence_id ?? ""}
            disabled={!options}
            onChange={(e) => {
              const pick = options?.sequences.find(
                (s) => s.id === Number(e.target.value),
              );
              patch({
                sequence_id: pick?.id ?? null,
                sequence_name: pick?.name ?? null,
              });
            }}
            className={inputClasses}
          >
            <option value="">
              {options ? "Série por omissão da conta" : "A carregar…"}
            </option>
            {(options?.sequences ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.isDefault ? " (por omissão)" : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ixTax" className={labelClasses}>
            IVA do alojamento
          </label>
          <select
            id="ixTax"
            value={form.tax_name ?? ""}
            disabled={!options}
            onChange={(e) => {
              const pick = options?.taxes.find(
                (t) => t.name === e.target.value,
              );
              patch({
                tax_name: pick?.name ?? null,
                vat_percentage: pick?.value ?? 6,
              });
            }}
            className={inputClasses}
          >
            <option value="">{options ? "Escolher…" : "A carregar…"}</option>
            {(options?.taxes ?? []).map((t) => (
              <option key={t.id} value={t.name}>
                {t.name} ({t.value}%)
              </option>
            ))}
          </select>
          <p className={hintClasses}>
            Os valores das reservas são tratados como já tendo IVA incluído.
          </p>
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="ixDescription" className={labelClasses}>
            Descrição na fatura
          </label>
          <input
            id="ixDescription"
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
          hint="Só para reservas concluídas a partir do momento em que ligares — o histórico antigo nunca é faturado."
        />
        <Toggle
          checked={form.auto_email}
          onChange={(value) => patch({ auto_email: value })}
          label="Enviar a fatura ao hóspede por email"
          hint="Enviada pela própria InvoiceXpress, com o PDF em anexo."
        />
        <Toggle
          checked={form.auto_credit_note}
          onChange={(value) => patch({ auto_credit_note: value })}
          label="Nota de crédito automática quando uma reserva faturada é cancelada"
          hint="Só atua com a emissão automática ligada."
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
          className={primary}
        >
          {isPending ? "A guardar..." : "Guardar preferências"}
        </button>
      </div>
    </div>
  );
}
