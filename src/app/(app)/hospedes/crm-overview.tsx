"use client";

import {
  CalendarCheck,
  Euro,
  Receipt,
  Repeat,
  Store,
  Users,
} from "lucide-react";
import { KpiCard } from "@/components/kpi-card";
import {
  CUSTOMER_SEGMENTS,
  CUSTOMER_SEGMENT_HINTS,
  CUSTOMER_SEGMENT_LABELS,
  CUSTOMER_SEGMENT_STYLES,
  type CrmOverview as Overview,
  type CustomerSegment,
} from "@/lib/crm-metrics";
import {
  formatCurrency,
  formatDecimal,
  formatNumber,
  formatPercent,
} from "@/lib/format";

const SEGMENT_BAR: Record<CustomerSegment, string> = {
  reserva_ativa: "bg-aurora",
  leal: "bg-success",
  em_risco: "bg-error",
  novo: "bg-action",
  a_reconquistar: "bg-highlight",
  inativo: "bg-ink-subdued",
  sem_estadias: "bg-surface-2",
};

// Indicadores da base de clientes: valor, frequência, segmentos e qualidade
// dos dados. Clicar num segmento filtra a lista de clientes.
export function CrmOverview({
  overview,
  activeSegment,
  onSegment,
}: {
  overview: Overview;
  activeSegment: CustomerSegment | null;
  onSegment: (segment: CustomerSegment | null) => void;
}) {
  const pct = (count: number) =>
    overview.customers > 0 ? (count / overview.customers) * 100 : 0;
  const segments = CUSTOMER_SEGMENTS.filter((s) => overview.segments[s] > 0);

  const dataRows: { label: string; count: number; hint?: string }[] = [
    {
      label: "E-mail pessoal",
      count: overview.data.realEmail,
      hint: "Os e-mails reencaminhados pela Booking/Airbnb não contam: não podem ser usados para marketing.",
    },
    { label: "Telefone", count: overview.data.phone },
    { label: "Nacionalidade", count: overview.data.nationality },
    { label: "Data de nascimento", count: overview.data.birthday },
    { label: "Documento", count: overview.data.document },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        <KpiCard
          label="Clientes"
          value={formatNumber(overview.customers)}
          icon={Users}
          hint={`${formatNumber(overview.withStays)} com estadias`}
        />
        <KpiCard
          label="LTV médio"
          value={formatCurrency(overview.avgLtv)}
          icon={Euro}
          hint="Valor total gasto por cliente"
        />
        <KpiCard
          label="AOV"
          value={formatCurrency(overview.avgAov)}
          icon={Receipt}
          hint="Valor médio por reserva"
        />
        <KpiCard
          label="Frequência de compra"
          value={formatDecimal(overview.bookingsPerCustomer, 2)}
          icon={CalendarCheck}
          hint="Reservas por cliente"
        />
        <KpiCard
          label="Taxa de repetição"
          value={formatPercent(overview.repeatRate * 100)}
          icon={Repeat}
          hint="Clientes com 2 ou mais estadias"
        />
        <KpiCard
          label="Reservas diretas"
          value={formatPercent(overview.directShare * 100)}
          icon={Store}
          hint="Sem comissão de plataforma"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        {/* Segmentos */}
        <div className="rounded-lg border border-border bg-canvas p-5 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-subdued">
              Segmentos de clientes
            </p>
            {activeSegment && (
              <button
                type="button"
                onClick={() => onSegment(null)}
                className="font-mono text-[10px] uppercase tracking-[0.12em] text-action hover:underline"
              >
                Limpar filtro
              </button>
            )}
          </div>
          <div className="mt-4 flex h-2 w-full overflow-hidden rounded-pill bg-surface-1">
            {segments.map((segment) => (
              <span
                key={segment}
                className={`nx-bar h-full ${SEGMENT_BAR[segment]}`}
                style={{ width: `${pct(overview.segments[segment])}%` }}
              />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {segments.map((segment) => {
              const active = activeSegment === segment;
              return (
                <button
                  key={segment}
                  type="button"
                  title={CUSTOMER_SEGMENT_HINTS[segment]}
                  aria-pressed={active}
                  onClick={() => onSegment(active ? null : segment)}
                  className={`flex items-center gap-2 rounded-pill border px-3 py-1.5 text-[12px] font-semibold transition-colors duration-base ${
                    active
                      ? "border-action bg-surface-2 text-ink"
                      : "border-border text-ink-muted hover:border-ink-subdued/60 hover:text-ink"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${SEGMENT_BAR[segment]}`}
                  />
                  {CUSTOMER_SEGMENT_LABELS[segment]}
                  <span
                    className={`rounded-pill px-1.5 py-0.5 font-mono text-[10px] ${CUSTOMER_SEGMENT_STYLES[segment]}`}
                  >
                    {formatNumber(overview.segments[segment])}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[12px] text-ink-subdued">
            Passa o rato por cima de um segmento para ver a regra. Clica para
            filtrar a lista.
          </p>
        </div>

        {/* Qualidade dos dados */}
        <div className="rounded-lg border border-border bg-canvas p-5 shadow-card">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-subdued">
            Qualidade da base de dados
          </p>
          <ul className="mt-4 flex flex-col gap-3">
            {dataRows.map((row, index) => {
              const value = pct(row.count);
              return (
                <li key={row.label} title={row.hint}>
                  <div className="flex items-center justify-between text-[13px] text-ink-muted">
                    <span>{row.label}</span>
                    <span className="font-mono text-[12px] tabular-nums text-ink">
                      {formatNumber(row.count)}
                      <span className="text-ink-subdued">
                        {" "}
                        · {formatPercent(value, 0)}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-pill bg-surface-1">
                    <div
                      className={`nx-bar h-full rounded-pill ${
                        value >= 70
                          ? "bg-success"
                          : value >= 30
                            ? "bg-highlight"
                            : "bg-error"
                      }`}
                      style={{
                        width: `${Math.max(value, 1)}%`,
                        animationDelay: `${index * 70}ms`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
