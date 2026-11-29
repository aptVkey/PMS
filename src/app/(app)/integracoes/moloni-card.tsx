"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Link2Off,
  RefreshCw,
} from "lucide-react";
import {
  MOLONI_DOCUMENT_TYPES,
  MOLONI_DOCUMENT_TYPE_LABELS,
  type MoloniDocumentType,
  type MoloniOptions,
  type MoloniSettings,
} from "@/lib/moloni-config";
import {
  disconnectMoloni,
  listMoloniCompaniesAction,
  loadMoloniOptionsAction,
  saveMoloniApp,
  saveMoloniSettings,
  selectMoloniCompany,
  type IntegrationsFormState,
} from "./actions";

const initialState: IntegrationsFormState = undefined;
const inputClasses =
  "min-h-11 w-full rounded-md border border-border bg-canvas px-3 text-body text-ink placeholder:text-ink-subdued focus:border-action focus:outline-none focus:ring-2 focus:ring-action focus:ring-offset-2";
const monoInput = `${inputClasses} font-mono text-[13px] placeholder:font-sans`;
const labelClasses = "text-body font-semibold text-ink";
const hintClasses = "text-[12px] text-ink-subdued";
const primary =
  "flex min-h-11 items-center justify-center gap-2 rounded-md bg-action px-4 text-body font-semibold text-on-primary hover:bg-action-hover disabled:opacity-60";
const secondary =
  "flex min-h-11 items-center justify-center gap-2 rounded-md border border-border px-4 text-body font-semibold text-ink hover:bg-surface-1 disabled:opacity-60";

const CALLBACK_ERRORS: Record<string, string> = {
  permissao: "Só o Administrador pode ligar o Moloni.",
  "sem-dados": "Guarda primeiro o Developer ID e o Client Secret.",
  expirado:
    "O pedido de ligação expirou. Carrega outra vez em «Ligar ao Moloni».",
  recusado: "O Moloni não autorizou a ligação.",
  token:
    "O Moloni recusou os dados da aplicação. Confirma o Developer ID, o Client Secret e o Redirect URI.",
};

export function MoloniCard({
  clientId,
  connected,
  companyId,
  companyName,
  settings,
  redirectUri,
  callback,
}: {
  clientId: string | null;
  connected: boolean;
  companyId: number | null;
  companyName: string | null;
  settings: MoloniSettings;
  redirectUri: string;
  callback: { ok: boolean; error: string | null } | null;
}) {
  const [state, formAction, pending] = useActionState(
    saveMoloniApp,
    initialState,
  );
  const [disconnecting, startDisconnect] = useTransition();
  const [copied, setCopied] = useState(false);
  const ready = connected && Boolean(companyId);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 rounded-lg border border-border bg-canvas p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-primary">
              <FileText className="h-5 w-5" strokeWidth={2} />
            </div>
            <div>
              <p className="text-body font-bold text-ink">Moloni</p>
              <p className="text-[12px] text-ink-subdued">
                Faturação certificada: faturas, faturas-recibo e notas de
                crédito das reservas, comunicadas à AT pelo Moloni.
              </p>
            </div>
          </div>
          {ready ? (
            <span className="flex items-center gap-1.5 rounded-pill bg-success/10 px-3 py-1 text-[12px] font-semibold text-success">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
              Ligado
            </span>
          ) : (
            <span className="rounded-pill bg-surface-1 px-3 py-1 text-[12px] font-semibold text-ink-subdued">
              {connected ? "Escolhe a empresa" : "Não ligado"}
            </span>
          )}
        </div>

        {callback && (
          <p
            aria-live="polite"
            className={`rounded-md px-4 py-3 text-body ${callback.ok ? "bg-success/10 font-semibold text-success" : "bg-error/10 text-error"}`}
          >
            {callback.ok
              ? "Conta Moloni ligada com sucesso."
              : (CALLBACK_ERRORS[callback.error ?? ""] ??
                "Não foi possível ligar o Moloni.")}
          </p>
        )}

        {ready && (
          <div className="flex flex-col gap-1 rounded-md bg-surface-1 px-4 py-3 text-[12px] text-ink-muted">
            <span>
              Empresa:{" "}
              <span className="font-semibold text-ink">{companyName}</span>
            </span>
            <span>
              Developer ID:{" "}
              <span className="font-mono text-ink">{clientId}</span>
            </span>
          </div>
        )}

        {!connected && (
          <>
            <ol className="flex list-decimal flex-col gap-1 rounded-md bg-surface-1 py-3 pl-8 pr-4 text-[12px] leading-relaxed text-ink-muted">
              <li>
                No Moloni, ativa o acesso à <b>API</b> (Área de Cliente →
                Developers) e cria uma aplicação.
              </li>
              <li>
                Como <b>Redirect URI</b>, usa exatamente:
                <span className="mt-1 flex items-center gap-2">
                  <code className="rounded bg-canvas px-2 py-1 font-mono text-ink">
                    {redirectUri}
                  </code>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(redirectUri);
                        setCopied(true);
                        window.setTimeout(() => setCopied(false), 2000);
                      } catch {
                        // Sem área de transferência: o endereço está visível.
                      }
                    }}
                    className="flex items-center gap-1 font-semibold text-action hover:underline"
                  >
                    <Copy className="h-3 w-3" />
                    {copied ? "Copiado" : "Copiar"}
                  </button>
                </span>
              </li>
              <li>
                Copia para aqui o <b>Developer ID</b> e o <b>Client Secret</b>,
                guarda, e carrega em <b>Ligar ao Moloni</b>: entras no site do
                Moloni e autorizas. A tua password nunca passa pela Noctiva.
              </li>
            </ol>

            <form action={formAction} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="moloniClientId" className={labelClasses}>
                    Developer ID
                  </label>
                  <input
                    id="moloniClientId"
                    name="clientId"
                    defaultValue={clientId ?? ""}
                    autoComplete="off"
                    required
                    className={monoInput}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="moloniSecret" className={labelClasses}>
                    Client Secret
                  </label>
                  <input
                    id="moloniSecret"
                    name="clientSecret"
                    type="password"
                    autoComplete="off"
                    placeholder={clientId ? "Preenche só para substituir" : ""}
                    className={monoInput}
                  />
                </div>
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
                <button type="submit" disabled={pending} className={secondary}>
                  {pending ? "A guardar..." : "Guardar dados da aplicação"}
                </button>
                {clientId && (
                  <a href="/api/moloni/connect" className={primary}>
                    <ExternalLink className="h-4 w-4" />
                    Ligar ao Moloni
                  </a>
                )}
              </div>
            </form>
          </>
        )}

        {connected && !companyId && <CompanyPicker />}

        {connected && (
          <div className="flex flex-wrap justify-end gap-3">
            <a href="/api/moloni/connect" className={secondary}>
              <RefreshCw className="h-4 w-4" />
              Voltar a autorizar
            </a>
            <button
              type="button"
              disabled={disconnecting}
              onClick={() =>
                startDisconnect(async () => void disconnectMoloni())
              }
              className={`${secondary} text-error hover:bg-error/5`}
            >
              <Link2Off className="h-4 w-4" />
              {disconnecting ? "A desligar..." : "Desligar"}
            </button>
          </div>
        )}
      </div>

      {ready && <MoloniSettingsForm settings={settings} />}
    </div>
  );
}

function CompanyPicker() {
  const [companies, setCompanies] = useState<
    { id: number; name: string; vat: string }[] | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    void listMoloniCompaniesAction().then((result) => {
      if (cancelled) return;
      if ("error" in result) setError(result.error);
      else setCompanies(result.companies);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-2 rounded-md border border-border p-4">
      <p className={labelClasses}>Em que empresa do Moloni faturar?</p>
      {error && <p className="text-body text-error">{error}</p>}
      {!companies && !error && (
        <p className={hintClasses}>A carregar empresas…</p>
      )}
      {companies?.map((company) => (
        <button
          key={company.id}
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const result = await selectMoloniCompany(company);
              if ("error" in result) setError(result.error);
            })
          }
          className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-left hover:border-action disabled:opacity-60"
        >
          <span className="font-semibold text-ink">{company.name}</span>
          <span className="font-mono text-[12px] text-ink-subdued">
            NIF {company.vat}
          </span>
        </button>
      ))}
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

function MoloniSettingsForm({ settings }: { settings: MoloniSettings }) {
  const [form, setForm] = useState(settings);
  const [options, setOptions] = useState<MoloniOptions | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();
  const patch = (next: Partial<MoloniSettings>) =>
    setForm((prev) => ({ ...prev, ...next }));

  useEffect(() => {
    let cancelled = false;
    void loadMoloniOptionsAction().then((result) => {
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
      const result = await saveMoloniSettings({
        document_type: form.document_type,
        document_set_id: form.document_set_id,
        document_set_name: form.document_set_name,
        tax_id: form.tax_id,
        vat_percentage: form.vat_percentage,
        payment_method_id: form.payment_method_id,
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

  const select = (
    id: string,
    label: string,
    value: number | null,
    list: { id: number; name: string; value?: number }[] | undefined,
    onPick: (item: { id: number; name: string; value?: number } | null) => void,
    hint?: string,
  ) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={labelClasses}>
        {label}
      </label>
      <select
        id={id}
        value={value ?? ""}
        onChange={(e) =>
          onPick(
            list?.find((item) => item.id === Number(e.target.value)) ?? null,
          )
        }
        disabled={!list}
        className={inputClasses}
      >
        <option value="">{list ? "Escolher…" : "A carregar do Moloni…"}</option>
        {(list ?? []).map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      {hint && <p className={hintClasses}>{hint}</p>}
    </div>
  );

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-border bg-canvas p-5 shadow-card">
      <div>
        <p className="text-body font-bold text-ink">Como faturar as reservas</p>
        <p className={hintClasses}>
          As opções vêm da tua conta Moloni. O artigo «Alojamento» e o cliente
          «Consumidor final» são criados no Moloni na primeira fatura, se ainda
          não existirem.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="moloniType" className={labelClasses}>
            Tipo de documento
          </label>
          <select
            id="moloniType"
            value={form.document_type}
            onChange={(e) =>
              patch({ document_type: e.target.value as MoloniDocumentType })
            }
            className={inputClasses}
          >
            {MOLONI_DOCUMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type} — {MOLONI_DOCUMENT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        {select(
          "moloniSet",
          "Série",
          form.document_set_id,
          options?.documentSets,
          (item) =>
            patch({
              document_set_id: item?.id ?? null,
              document_set_name: item?.name ?? null,
            }),
        )}
        {select(
          "moloniTax",
          "IVA do alojamento",
          form.tax_id,
          options?.taxes.map((t) => ({
            ...t,
            name: `${t.name} (${t.value}%)`,
          })),
          (item) =>
            patch({
              tax_id: item?.id ?? null,
              vat_percentage: item?.value ?? 6,
            }),
          "Os valores das reservas são tratados como já tendo IVA incluído.",
        )}
        {select(
          "moloniPayment",
          "Método de pagamento",
          form.payment_method_id,
          options?.paymentMethods,
          (item) => patch({ payment_method_id: item?.id ?? null }),
          form.document_type === "FR"
            ? "Obrigatório na fatura-recibo."
            : undefined,
        )}
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="moloniDescription" className={labelClasses}>
            Descrição na fatura
          </label>
          <input
            id="moloniDescription"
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
          hint="O Moloni não envia pela API: a Noctiva envia o link do PDF pelo Resend (Integrações → Comunicação)."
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
