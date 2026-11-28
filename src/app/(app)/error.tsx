"use client";

import { RotateCcw } from "lucide-react";
import { BrandMark } from "@/components/brand/logo";

// Erro inesperado numa página da gestão: mantém o menu e permite tentar de novo.
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60svh] flex-col items-center justify-center text-center">
      <BrandMark size={56} />
      <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.18em] text-error">
        Erro · {error.digest ?? "inesperado"}
      </p>
      <h1 className="mt-3 text-ink">Algo correu mal nesta página.</h1>
      <p className="mt-3 max-w-md text-body text-ink-muted">
        Os teus dados estão seguros. Tenta carregar outra vez; se continuar,
        envia-nos o código acima.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 flex min-h-11 items-center gap-2 rounded-md bg-action px-5 text-body font-semibold text-on-primary hover:bg-action-hover"
      >
        <RotateCcw className="h-4 w-4" />
        Tentar de novo
      </button>
    </div>
  );
}
