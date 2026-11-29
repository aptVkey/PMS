import { ArrowDown, ArrowUp, Minus, type LucideIcon } from "lucide-react";

import { formatDecimal, formatPercent } from "@/lib/format";
import { AnimatedValue } from "@/components/animated-value";
export type KpiComparison = {
  // Variação face ao período homólogo; null = sem base de comparação.
  delta: number | null;
  unit: "%" | "pp";
  // Valor do período homólogo, já formatado.
  previous: string;
  hasBase: boolean;
};

function formatDelta(delta: number, unit: "%" | "pp"): string {
  const abs = Math.abs(delta);
  return unit === "pp" ? `${formatDecimal(abs)} p.p.` : formatPercent(abs);
}

function ComparisonRow({ comparison }: { comparison: KpiComparison }) {
  if (!comparison.hasBase) {
    return (
      <p className="mt-auto border-t border-border pt-3 text-[12px] text-ink-subdued">
        Sem dados do ano anterior
      </p>
    );
  }

  const { delta } = comparison;
  // Variações abaixo de 0,05 aparecem como "0.0" — trata-as como estáveis.
  const stable = delta === null || Math.abs(delta) < 0.05;
  const up = !stable && delta > 0;

  return (
    <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-3">
      <p
        className={`flex items-center gap-1 text-[13px] font-semibold ${
          stable ? "text-ink-subdued" : up ? "text-success" : "text-error"
        }`}
      >
        {stable ? (
          <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />
        ) : up ? (
          <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.5} />
        ) : (
          <ArrowDown className="h-3.5 w-3.5" strokeWidth={2.5} />
        )}
        {delta === null ? "—" : formatDelta(delta, comparison.unit)}
      </p>
      <p className="text-right text-[11px] text-ink-subdued">
        Ano anterior
        <span className="block text-[12px] font-semibold text-ink-muted">
          {comparison.previous}
        </span>
      </p>
    </div>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  comparison,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  comparison?: KpiComparison;
}) {
  return (
    <div className="nx-card flex h-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-canvas p-5 shadow-card">
      <div className="flex items-center justify-between gap-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-subdued">
        <span>{label}</span>
        <span className="nx-card-icon flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-1 text-action">
          <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
        </span>
      </div>
      <p className="ui-stat text-[clamp(22px,2.4vw,30px)] font-semibold leading-none tracking-[-0.045em] text-ink">
        <AnimatedValue value={value} />
      </p>
      {hint && (
        <p className="text-[11px] leading-relaxed text-ink-subdued">{hint}</p>
      )}
      {comparison && <ComparisonRow comparison={comparison} />}
    </div>
  );
}
