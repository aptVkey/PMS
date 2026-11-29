"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search, UserPlus, X } from "lucide-react";
import type { Guest } from "@/lib/guests";

// Escolha do hóspede da reserva: pesquisa por nome, email ou telefone entre
// os hóspedes do CRM, ou cria um novo ali mesmo. O hóspede novo só é criado
// no CRM quando a reserva é guardada (campos newGuest* do formulário).
export function GuestPicker({
  guests,
  defaultGuestId,
  inputClasses,
}: {
  guests: Pick<Guest, "id" | "name" | "email" | "phone">[];
  defaultGuestId?: string;
  inputClasses: string;
}) {
  const initial = guests.find((g) => g.id === defaultGuestId) ?? null;
  const [selected, setSelected] = useState(initial);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(guests.length === 0);
  const [newGuest, setNewGuest] = useState({
    name: "",
    email: "",
    phone: "",
    nationality: "",
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  // A lista abre num portal (por cima do modal) para não ser cortada pela
  // área com scroll do formulário; a posição segue o campo de pesquisa.
  const [box, setBox] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  useEffect(() => {
    if (!open || selected) return;
    function place() {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(
        Math.max(rect.width, 420),
        window.innerWidth - rect.left - 16,
      );
      const top = rect.bottom + 4;
      setBox({
        top,
        left: rect.left,
        width,
        maxHeight: Math.max(200, Math.min(380, window.innerHeight - top - 16)),
      });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, selected]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return guests.slice(0, 8);
    const digits = q.replace(/\D/g, "");
    return guests
      .filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          (g.email ?? "").toLowerCase().includes(q) ||
          (digits.length >= 3 &&
            (g.phone ?? "").replace(/\D/g, "").includes(digits)),
      )
      .slice(0, 8);
  }, [guests, query]);

  function startCreating() {
    setCreating(true);
    setSelected(null);
    setOpen(false);
    setNewGuest((g) => ({ ...g, name: g.name || query.trim() }));
  }

  if (creating) {
    return (
      <div
        data-creating="true"
        className="flex flex-col gap-2 rounded-md border border-action/40 bg-action/5 p-3"
      >
        <input type="hidden" name="guestId" value="" />
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-action">
            <UserPlus className="h-3.5 w-3.5" />
            Novo hóspede — fica no CRM ao guardar
          </span>
          {guests.length > 0 && (
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="text-[12px] font-semibold text-ink-muted hover:text-ink"
            >
              Escolher existente
            </button>
          )}
        </div>
        <input
          name="newGuestName"
          required
          value={newGuest.name}
          onChange={(e) => setNewGuest({ ...newGuest, name: e.target.value })}
          placeholder="Nome completo"
          aria-label="Nome do novo hóspede"
          maxLength={120}
          className={inputClasses}
        />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            name="newGuestEmail"
            type="email"
            value={newGuest.email}
            onChange={(e) =>
              setNewGuest({ ...newGuest, email: e.target.value })
            }
            placeholder="Email (opcional)"
            aria-label="Email do novo hóspede"
            className={inputClasses}
          />
          <input
            name="newGuestPhone"
            type="tel"
            value={newGuest.phone}
            onChange={(e) =>
              setNewGuest({ ...newGuest, phone: e.target.value })
            }
            placeholder="Telefone (opcional)"
            aria-label="Telefone do novo hóspede"
            className={inputClasses}
          />
        </div>
        <input
          name="newGuestNationality"
          value={newGuest.nationality}
          onChange={(e) =>
            setNewGuest({ ...newGuest, nationality: e.target.value })
          }
          placeholder="Nacionalidade (opcional)"
          aria-label="Nacionalidade do novo hóspede"
          maxLength={60}
          className={inputClasses}
        />
        <p className="text-[11px] text-ink-subdued">
          O resto do perfil (data de nascimento, documento, NIF) é preenchido
          sozinho quando o hóspede fizer o check-in online.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <input type="hidden" name="guestId" value={selected?.id ?? ""} />
      {selected ? (
        <div
          className={`${inputClasses} flex items-center justify-between gap-2`}
        >
          <span className="truncate">
            {selected.name}
            {selected.email && (
              <span className="ml-1.5 text-[12px] text-ink-subdued">
                {selected.email}
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              setOpen(true);
              window.setTimeout(() => inputRef.current?.focus(), 0);
            }}
            aria-label="Trocar hóspede"
            className="shrink-0 rounded p-0.5 text-ink-subdued hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div ref={anchorRef} className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subdued" />
          <input
            ref={inputRef}
            id="guestId"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 150)}
            placeholder="Pesquisar ou criar hóspede…"
            autoComplete="off"
            role="combobox"
            aria-expanded={open}
            aria-controls="guest-options"
            className={`${inputClasses} pl-9`}
          />
        </div>
      )}

      {open &&
        !selected &&
        box &&
        createPortal(
          <div
            style={{
              top: box.top,
              left: box.left,
              width: box.width,
              maxHeight: box.maxHeight,
            }}
            className="fixed z-[60] flex flex-col overflow-hidden rounded-md border border-border bg-canvas shadow-popover"
          >
            <ul
              id="guest-options"
              role="listbox"
              className="min-h-0 flex-1 overflow-y-auto py-1"
            >
              {matches.map((guest) => (
                <li key={guest.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setSelected(guest);
                      setOpen(false);
                      setQuery("");
                    }}
                    className="flex w-full min-w-0 flex-col items-start px-3 py-2 text-left hover:bg-surface-1"
                  >
                    <span className="w-full truncate text-body font-semibold text-ink">
                      {guest.name}
                    </span>
                    {(guest.email || guest.phone) && (
                      <span className="w-full truncate text-[12px] text-ink-subdued">
                        {[guest.email, guest.phone].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </button>
                </li>
              ))}
              {matches.length === 0 && (
                <li className="px-3 py-2 text-[12px] text-ink-subdued">
                  Nenhum hóspede com «{query}».
                </li>
              )}
            </ul>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={startCreating}
              className="flex w-full shrink-0 items-center gap-2 border-t border-border px-3 py-2.5 text-left text-body font-semibold text-action hover:bg-action/5"
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {query.trim()
                  ? `Criar novo hóspede «${query.trim()}»`
                  : "Criar novo hóspede"}
              </span>
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
}
