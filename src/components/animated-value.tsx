"use client";

import { useEffect, useRef, useState } from "react";

// Anima um valor já formatado em pt-PT ("121,61 €", "€ 118 747", "33,5%",
// "5,0 noites"): os algarismos contam até ao valor ao entrar na página e
// deslizam do valor anterior para o novo quando ele muda (ex.: trocar o
// período nos Dados). Prefixo, sufixo e casas decimais mantêm-se. Textos sem
// número ("—") aparecem tal como estão.

// Espaços (incluindo os finos do pt-PT) só contam se vierem antes de outro
// algarismo — "733 noites" mantém o espaço antes de "noites".
const NUMBER = /-?\d(?:\d|[\s\u00a0\u202f](?=\d))*(?:,\d+)?/;
const DURATION = 1400;

type Parsed = {
  prefix: string;
  suffix: string;
  value: number;
  decimals: number;
};

function parse(text: string): Parsed | null {
  const match = NUMBER.exec(text);
  if (!match) return null;
  const raw = match[0].trim();
  const [intPart, decPart = ""] = raw.split(",");
  const value = Number(
    `${intPart.replace(/[\s\u00a0\u202f]/g, "")}.${decPart || "0"}`,
  );
  if (!Number.isFinite(value)) return null;
  return {
    prefix: text.slice(0, match.index),
    suffix: text.slice(match.index + match[0].length),
    value,
    decimals: decPart.length,
  };
}

function render(parsed: Parsed, value: number): string {
  const number = new Intl.NumberFormat("pt-PT", {
    minimumFractionDigits: parsed.decimals,
    maximumFractionDigits: parsed.decimals,
  }).format(value);
  return `${parsed.prefix}${number}${parsed.suffix}`;
}

// Abrandamento suave no fim (sem arranque brusco).
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function AnimatedValue({ value }: { value: string }) {
  const [display, setDisplay] = useState(value);
  const previous = useRef<number | null>(null);

  useEffect(() => {
    const target = parse(value);
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // Rede de segurança: se o browser não animar (separador em segundo
    // plano), o valor final aparece na mesma.
    const settle = window.setTimeout(() => setDisplay(value), DURATION + 150);

    if (!target || reduce) {
      previous.current = target?.value ?? null;
      const id = requestAnimationFrame(() => setDisplay(value));
      return () => {
        cancelAnimationFrame(id);
        window.clearTimeout(settle);
      };
    }

    const from = previous.current ?? 0;
    previous.current = target.value;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / DURATION);
      setDisplay(
        t >= 1
          ? value
          : render(target, from + (target.value - from) * easeOut(t)),
      );
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
    };
  }, [value]);

  return (
    <>
      {/* Leitores de ecrã leem o valor final, não a contagem. */}
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">{display}</span>
    </>
  );
}
