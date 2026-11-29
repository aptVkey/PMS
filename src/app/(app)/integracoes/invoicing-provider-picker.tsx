"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import {
  INVOICING_PROVIDER_LABELS,
  type InvoicingProviderKey,
} from "@/lib/moloni-config";
import { setInvoicingProvider } from "./actions";

// Escolha do software de faturação: dá para ligar os dois, mas as novas
// faturas saem só do que estiver ativo (as notas de crédito saem sempre do
// software onde a fatura foi emitida).
export function InvoicingProviderPicker({
  active,
  tocConnected,
  moloniConnected,
  initial,
  toc,
  moloni,
  recent,
}: {
  active: InvoicingProviderKey | null;
  tocConnected: boolean;
  moloniConnected: boolean;
  initial: InvoicingProviderKey | null;
  toc: React.ReactNode;
  moloni: React.ReactNode;
  recent: React.ReactNode;
}) {
  const [view, setView] = useState<InvoicingProviderKey>(
    initial ?? active ?? "toconline",
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const connected = { toconline: tocConnected, moloni: moloniConnected };

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-canvas p-5 shadow-card">
        <div>
          <p className="text-body font-bold text-ink">Software de faturação</p>
          <p className="text-[12px] text-ink-subdued">
            Liga a TOC Online ou o Moloni. As faturas das reservas saem do
            software <b>ativo</b>; podes trocar a qualquer momento.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["toconline", "moloni"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              aria-pressed={view === key}
              className={`flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-left transition-colors duration-base ${
                view === key
                  ? "border-action bg-action/5"
                  : "border-border hover:bg-surface-1"
              }`}
            >
              <span className="text-body font-semibold text-ink">
                {INVOICING_PROVIDER_LABELS[key]}
              </span>
              {active === key ? (
                <span className="flex items-center gap-1 rounded-pill bg-success/12 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                  <CheckCircle2 className="h-3 w-3" />
                  Ativo
                </span>
              ) : connected[key] ? (
                <span className="rounded-pill bg-surface-2 px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                  Ligado
                </span>
              ) : (
                <span className="text-[11px] text-ink-subdued">Não ligado</span>
              )}
            </button>
          ))}
        </div>
        {connected[view] && active !== view && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface-1 px-4 py-3 text-[13px] text-ink-muted">
            <span>
              {active
                ? `As faturas estão a sair do ${INVOICING_PROVIDER_LABELS[active]}.`
                : "Ainda não há software ativo."}
            </span>
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  const result = await setInvoicingProvider(view);
                  if ("error" in result) setError(result.error);
                })
              }
              className="min-h-9 rounded-md bg-action px-3 text-[13px] font-semibold text-on-primary hover:bg-action-hover disabled:opacity-60"
            >
              Faturar com o {INVOICING_PROVIDER_LABELS[view]}
            </button>
          </div>
        )}
        {error && <p className="text-body text-error">{error}</p>}
      </div>

      {view === "toconline" ? toc : moloni}
      {recent}
    </div>
  );
}
