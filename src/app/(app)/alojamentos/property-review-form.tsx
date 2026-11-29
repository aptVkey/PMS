"use client";

import { useState, useTransition } from "react";
import { Pencil, Star } from "lucide-react";
import { updateProperty } from "./actions";

const inputClasses =
  "min-h-9 min-w-0 flex-1 rounded-md border border-border bg-canvas px-2 text-body text-ink focus:border-action focus:outline-none";

// Link de avaliação do alojamento (ex.: Google) — usado nos emails através
// da variável {{review_link}}.
export function PropertyReviewForm({
  propertyId,
  reviewUrl,
  onSaved,
}: {
  propertyId: string;
  reviewUrl: string | null;
  onSaved: (url: string | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(reviewUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      const result = await updateProperty(propertyId, { reviewUrl: value });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setError(null);
      onSaved(value.trim() || null);
      setEditing(false);
    });
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        title="Usado nos emails com a variável {{review_link}}"
        className="group flex max-w-full items-center gap-2 text-left text-body text-ink-muted"
      >
        <Star className="h-4 w-4 shrink-0" strokeWidth={2} />
        <span className="truncate">
          {reviewUrl
            ? `Avaliações: ${reviewUrl}`
            : "Adicionar link de avaliação"}
        </span>
        <Pencil
          className="h-3.5 w-3.5 shrink-0 text-ink-subdued opacity-0 transition-opacity duration-fast ease-standard group-hover:opacity-100"
          strokeWidth={2}
        />
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="url"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="https://g.page/r/…/review"
          aria-label="Link de avaliação"
          className={inputClasses}
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="min-h-9 rounded-md bg-action px-3 text-[13px] font-semibold text-on-primary hover:bg-action-hover disabled:opacity-60"
        >
          {isPending ? "A guardar..." : "Guardar"}
        </button>
        <button
          type="button"
          onClick={() => {
            setValue(reviewUrl ?? "");
            setError(null);
            setEditing(false);
          }}
          disabled={isPending}
          className="min-h-9 rounded-md border border-border bg-canvas px-3 text-[13px] font-semibold text-ink hover:bg-surface-1 disabled:opacity-60"
        >
          Cancelar
        </button>
      </div>
      <p className="text-[12px] text-ink-subdued">
        Ex.: o link «Pedir avaliações» do Perfil da Empresa no Google. Fica
        disponível nos emails como {"{{review_link}}"}.
      </p>
      {error && <p className="text-[12px] text-error">{error}</p>}
    </div>
  );
}
