"use client";

import { useId, useMemo, useState } from "react";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { RevenueGranularity, RevenuePoint } from "@/lib/reporting";

const VIEW_W = 1000;
const VIEW_H = 240;
const PAD_TOP = 16;
const PAD_BOTTOM = 8;

const GRANULARITY_LABEL: Record<RevenueGranularity, string> = {
  dia: "por dia",
  semana: "por semana",
  mes: "por mês",
};

// Escala do eixo Y com passos "redondos" (1, 2, 2,5 ou 5 × 10^n) e no
// máximo 5 divisões — dá 5k / 10k / 15k / 20k / 25k em vez de 6,3k / 13k.
function niceScale(value: number): { max: number; ticks: number[] } {
  if (value <= 0) return { max: 1, ticks: [0, 1] };
  const exponent = Math.floor(Math.log10(value / 5));
  for (let e = exponent; e <= exponent + 2; e++) {
    for (const f of [1, 2, 2.5, 5]) {
      const step = f * 10 ** e;
      const count = Math.ceil(value / step);
      if (count <= 5) {
        const ticks = Array.from({ length: count + 1 }, (_, i) => i * step);
        return { max: count * step, ticks };
      }
    }
  }
  return { max: value, ticks: [0, value] };
}

function compactEuro(value: number): string {
  if (value >= 1000) {
    const k = value / 1000;
    return `${k.toLocaleString("pt-PT", { maximumFractionDigits: k < 10 ? 1 : 0 })}k €`;
  }
  return `${Math.round(value)} €`;
}

// Gráfico de área da receita: linha de Sinal para o período, tracejado
// Aurora para o mesmo período do ano anterior. SVG sem dependências.
export function RevenueChart({
  points,
  granularity,
  showPrevious,
}: {
  points: RevenuePoint[];
  granularity: RevenueGranularity;
  showPrevious: boolean;
}) {
  const gradientId = useId();
  const [hovered, setHovered] = useState<number | null>(null);

  const total = points.reduce((sum, p) => sum + p.value, 0);
  const previousTotal = points.reduce((sum, p) => sum + (p.previous ?? 0), 0);
  const delta =
    showPrevious && previousTotal > 0
      ? ((total - previousTotal) / previousTotal) * 100
      : null;

  const { max, ticks } = niceScale(
    Math.max(
      ...points.map((p) => p.value),
      ...(showPrevious ? points.map((p) => p.previous ?? 0) : [0]),
      0,
    ),
  );

  const geometry = useMemo(() => {
    const n = points.length;
    const x = (i: number) => (n <= 1 ? VIEW_W / 2 : (i / (n - 1)) * VIEW_W);
    const y = (v: number) =>
      VIEW_H - PAD_BOTTOM - (v / max) * (VIEW_H - PAD_TOP - PAD_BOTTOM);
    const line = (values: number[]) =>
      values
        .map(
          (v, i) =>
            `${i === 0 ? "M" : "L"}${x(i).toFixed(2)} ${y(v).toFixed(2)}`,
        )
        .join(" ");
    const current = line(points.map((p) => p.value));
    const previous = line(points.map((p) => p.previous ?? 0));
    const area =
      n > 0 ? `${current} L${x(n - 1)} ${VIEW_H} L${x(0)} ${VIEW_H} Z` : "";
    return { x, y, current, previous, area };
  }, [points, max]);

  // No máximo ~12 etiquetas no eixo X, sempre com a primeira e a última.
  const labelStep = Math.max(1, Math.ceil(points.length / 12));
  const signature = `${points[0]?.start}-${points.at(-1)?.end}-${points.length}`;
  const hoveredPoint = hovered !== null ? points[hovered] : null;
  const empty = total === 0 && (!showPrevious || previousTotal === 0);

  return (
    <div className="rounded-lg border border-border bg-canvas p-5 shadow-card md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-subdued">
            Receita · {GRANULARITY_LABEL[granularity]}
          </p>
          <p className="ui-stat mt-2 text-[clamp(24px,2.6vw,32px)] font-semibold leading-none tracking-[-0.045em] text-ink">
            {formatCurrency(total)}
          </p>
          {delta !== null && (
            <p
              className={`mt-2 font-mono text-[12px] ${delta >= 0 ? "text-success" : "text-error"}`}
            >
              {delta >= 0 ? "▲" : "▼"} {formatPercent(Math.abs(delta))}
              <span className="text-ink-subdued">
                {" "}
                vs. ano anterior ({formatCurrency(previousTotal)})
              </span>
            </p>
          )}
        </div>
        <div className="flex gap-4 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subdued">
          <span className="flex items-center gap-2">
            <span className="h-0.5 w-4 rounded bg-action" />
            Este período
          </span>
          {showPrevious && (
            <span className="flex items-center gap-2">
              <span className="h-0 w-4 border-t border-dashed border-aurora" />
              Ano anterior
            </span>
          )}
        </div>
      </div>

      {empty ? (
        <div className="mt-6 flex h-[220px] items-center justify-center rounded-md border border-dashed border-border text-body text-ink-subdued">
          Sem receita neste período.
        </div>
      ) : (
        <div className="mt-6 flex gap-3">
          {/* Eixo Y */}
          <div className="relative h-[220px] w-12 shrink-0 font-mono text-[10px] text-ink-subdued">
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute right-0 -translate-y-1/2"
                style={{ top: `${(geometry.y(tick) / VIEW_H) * 100}%` }}
              >
                {compactEuro(tick)}
              </span>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <div
              className="relative h-[220px]"
              onMouseLeave={() => setHovered(null)}
            >
              <svg
                viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full overflow-visible"
                aria-hidden
              >
                {ticks.slice(1).map((tick) => (
                  <line
                    key={tick}
                    x1="0"
                    x2={VIEW_W}
                    y1={geometry.y(tick)}
                    y2={geometry.y(tick)}
                    stroke="var(--color-border)"
                    strokeDasharray="3 5"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                <line
                  x1="0"
                  x2={VIEW_W}
                  y1={geometry.y(0)}
                  y2={geometry.y(0)}
                  stroke="var(--color-border)"
                  vectorEffect="non-scaling-stroke"
                />
                {hovered !== null && (
                  <line
                    x1={geometry.x(hovered)}
                    x2={geometry.x(hovered)}
                    y1={PAD_TOP / 2}
                    y2={VIEW_H}
                    stroke="var(--color-ink-subdued)"
                    strokeOpacity="0.5"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
              </svg>

              {/* Séries: revelam-se da esquerda para a direita a cada período. */}
              <div key={signature} className="nx-reveal-x absolute inset-0">
                <svg
                  viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                  preserveAspectRatio="none"
                  className="h-full w-full overflow-visible"
                  aria-hidden
                >
                  <defs>
                    <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="var(--color-action)"
                        stopOpacity="0.28"
                      />
                      <stop
                        offset="100%"
                        stopColor="var(--color-action)"
                        stopOpacity="0"
                      />
                    </linearGradient>
                  </defs>
                  <path d={geometry.area} fill={`url(#${gradientId})`} />
                  {showPrevious && (
                    <path
                      d={geometry.previous}
                      fill="none"
                      stroke="var(--color-aurora)"
                      strokeOpacity="0.75"
                      strokeWidth="1.5"
                      strokeDasharray="5 5"
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                  <path
                    d={geometry.current}
                    fill="none"
                    stroke="var(--color-action)"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </div>

              {/* Pontos do hover em HTML (não deformam com o SVG esticado). */}
              {hoveredPoint && hovered !== null && (
                <>
                  <span
                    className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-canvas bg-action shadow-[0_0_0_4px_rgba(163,70,42,0.18)]"
                    style={{
                      left: `${(geometry.x(hovered) / VIEW_W) * 100}%`,
                      top: `${(geometry.y(hoveredPoint.value) / VIEW_H) * 100}%`,
                    }}
                  />
                  {showPrevious && hoveredPoint.previous !== null && (
                    <span
                      className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-canvas bg-aurora"
                      style={{
                        left: `${(geometry.x(hovered) / VIEW_W) * 100}%`,
                        top: `${(geometry.y(hoveredPoint.previous) / VIEW_H) * 100}%`,
                      }}
                    />
                  )}
                  <div
                    className="pointer-events-none absolute top-0 z-10 min-w-[200px] whitespace-nowrap rounded-md border border-border bg-surface-1/95 px-3 py-2 shadow-popover backdrop-blur"
                    style={{
                      left: `${(geometry.x(hovered) / VIEW_W) * 100}%`,
                      transform: `translateX(${hovered > points.length / 2 ? "calc(-100% - 12px)" : "12px"})`,
                    }}
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-subdued">
                      {hoveredPoint.fullLabel}
                    </p>
                    <p className="mt-1 text-[14px] font-semibold text-ink">
                      {formatCurrency(hoveredPoint.value)}
                    </p>
                    {showPrevious && hoveredPoint.previous !== null && (
                      <>
                        <p className="text-[12px] text-ink-muted">
                          <span className="text-aurora">Ano anterior</span>{" "}
                          {formatCurrency(hoveredPoint.previous)}
                        </p>
                        {(() => {
                          // Variação face ao mesmo período do ano anterior.
                          const previous = hoveredPoint.previous;
                          if (previous === 0) {
                            return (
                              <p className="mt-1.5 border-t border-border pt-1.5 font-mono text-[11px] text-ink-subdued">
                                {hoveredPoint.value > 0
                                  ? "Sem base no ano anterior"
                                  : "Sem receita nos dois anos"}
                              </p>
                            );
                          }
                          const change =
                            ((hoveredPoint.value - previous) / previous) * 100;
                          const stable = Math.abs(change) < 0.05;
                          return (
                            <p
                              className={`mt-1.5 border-t border-border pt-1.5 font-mono text-[12px] font-semibold ${
                                stable
                                  ? "text-ink-subdued"
                                  : change > 0
                                    ? "text-success"
                                    : "text-error"
                              }`}
                            >
                              {stable ? "■" : change > 0 ? "▲" : "▼"}{" "}
                              {formatPercent(Math.abs(change))}
                              <span className="font-normal text-ink-subdued">
                                {" "}
                                vs. ano anterior
                              </span>
                            </p>
                          );
                        })()}
                      </>
                    )}
                  </div>
                </>
              )}

              {/* Zonas de hover, uma por ponto. */}
              <div className="absolute inset-0 flex">
                {points.map((point, index) => (
                  <div
                    key={point.start}
                    className="h-full flex-1"
                    onMouseEnter={() => setHovered(index)}
                  />
                ))}
              </div>
            </div>

            {/* Eixo X */}
            <div className="relative mt-3 h-4 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subdued">
              {points.map((point, index) =>
                index % labelStep === 0 || index === points.length - 1 ? (
                  <span
                    key={point.start}
                    className={`absolute whitespace-nowrap ${
                      index === 0
                        ? ""
                        : index === points.length - 1
                          ? "-translate-x-full"
                          : "-translate-x-1/2"
                    } ${index !== points.length - 1 && index + labelStep > points.length - 1 && index !== 0 ? "hidden" : ""} ${
                      // Em ecrãs pequenos, só uma etiqueta em cada três.
                      index !== 0 &&
                      index !== points.length - 1 &&
                      index % (labelStep * 3) !== 0
                        ? "max-sm:hidden"
                        : ""
                    } ${
                      index !== points.length - 1 &&
                      index + labelStep * 3 > points.length - 1 &&
                      index !== 0
                        ? "max-sm:hidden"
                        : ""
                    }`}
                    style={{ left: `${(geometry.x(index) / VIEW_W) * 100}%` }}
                  >
                    {point.label}
                  </span>
                ) : null,
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
