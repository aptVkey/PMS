"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Search,
  Users,
} from "lucide-react";
import type { Guest } from "@/lib/guests";
import type { CrmTag } from "@/lib/crm";
import {
  CUSTOMER_SEGMENT_LABELS,
  EMAIL_KIND_LABELS,
  type CustomerProfile,
  type CustomerSegment,
} from "@/lib/crm-metrics";
import { formatDecimal } from "@/lib/format";
import type { GuestBooking } from "./page";
import { GuestRow } from "./guest-row";
import { GuestFormModal } from "./guest-form-modal";

const selectClasses =
  "min-h-11 rounded-md border border-border bg-canvas px-3 text-body text-ink focus:border-action focus:outline-none";

const PAGE_SIZE = 25;

type SortKey =
  | "name"
  | "bookings"
  | "ltv"
  | "aov"
  | "frequency"
  | "lastStay"
  | "completeness";

const SORT_LABELS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "name", label: "Cliente" },
  { key: "bookings", label: "Reservas", align: "right" },
  { key: "ltv", label: "LTV", align: "right" },
  { key: "aov", label: "AOV", align: "right" },
  { key: "frequency", label: "Frequência", align: "right" },
];

function sortValue(
  guest: Guest,
  profile: CustomerProfile | undefined,
  key: SortKey,
) {
  switch (key) {
    case "name":
      return guest.name.toLowerCase();
    case "bookings":
      return profile?.bookings ?? 0;
    case "ltv":
      return profile?.ltv ?? 0;
    case "aov":
      return profile?.aov ?? 0;
    case "frequency":
      return profile?.frequencyPerYear ?? 0;
    case "lastStay":
      return profile?.nextStay ?? profile?.lastStay ?? "";
    case "completeness":
      return profile?.completeness.score ?? 0;
  }
}

// Exporta a lista (já filtrada) para CSV — separador ";" e BOM para o Excel
// em português abrir com acentos e colunas certas.
export function exportCsv(
  guests: Guest[],
  profiles: Map<string, CustomerProfile>,
  fileName = "clientes",
) {
  const money = (v: number) => v.toFixed(2).replace(".", ",");
  const header = [
    "Nome",
    "E-mail",
    "Tipo de e-mail",
    "Telefone",
    "Nacionalidade",
    "Segmento",
    "VIP",
    "Reservas",
    "LTV (€)",
    "AOV (€)",
    "Frequência (reservas/ano)",
    "Noites",
    "Primeira estadia",
    "Última estadia",
    "Próxima estadia",
    "Alojamentos",
    "Canais",
    "Perfil completo (%)",
  ];
  const rows = guests.map((g) => {
    const p = profiles.get(g.id);
    return [
      g.name,
      g.email ?? "",
      p ? EMAIL_KIND_LABELS[p.emailKind] : "",
      g.phone ?? "",
      g.nationality ?? "",
      p ? CUSTOMER_SEGMENT_LABELS[p.segment] : "",
      p?.vip ? "Sim" : "Não",
      String(p?.bookings ?? 0),
      money(p?.ltv ?? 0),
      money(p?.aov ?? 0),
      formatDecimal(p?.frequencyPerYear ?? 0, 2),
      String(p?.nights ?? 0),
      p?.firstStay ?? "",
      p?.lastStay ?? "",
      p?.nextStay ?? "",
      (p?.properties ?? []).map((x) => x.name).join(", "),
      Object.keys(p?.channels ?? {}).join(", "),
      String(p?.completeness.score ?? 0),
    ];
  });
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(";"))
    .join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function GuestsTab({
  guests,
  bookings,
  profiles,
  tags,
  tagIdsByGuest,
  segmentFilter,
  onOpen,
}: {
  guests: Guest[];
  bookings: GuestBooking[];
  profiles: Map<string, CustomerProfile>;
  tags: CrmTag[];
  tagIdsByGuest: Map<string, string[]>;
  segmentFilter: CustomerSegment | null;
  onOpen: (guestId: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [nationalityFilter, setNationalityFilter] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({
    key: "ltv",
    desc: true,
  });
  const [page, setPage] = useState(0);

  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const bookingsByGuest = useMemo(() => {
    const map = new Map<string, GuestBooking[]>();
    for (const booking of bookings) {
      const list = map.get(booking.guest_id);
      if (list) list.push(booking);
      else map.set(booking.guest_id, [booking]);
    }
    return map;
  }, [bookings]);

  const nationalities = useMemo(() => {
    const values = new Set(
      guests.map((g) => g.nationality).filter((n): n is string => !!n),
    );
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [guests]);

  const propertyNames = useMemo(() => {
    const values = new Set<string>();
    for (const profile of profiles.values()) {
      for (const property of profile.properties) values.add(property.name);
    }
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [profiles]);

  const filteredGuests = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = guests.filter((guest) => {
      const profile = profiles.get(guest.id);
      if (
        q &&
        !guest.name.toLowerCase().includes(q) &&
        !guest.email?.toLowerCase().includes(q) &&
        !guest.phone?.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (segmentFilter && profile?.segment !== segmentFilter) return false;
      if (nationalityFilter && guest.nationality !== nationalityFilter) {
        return false;
      }
      if (
        propertyFilter &&
        !profile?.properties.some((p) => p.name === propertyFilter)
      ) {
        return false;
      }
      if (
        tagFilter &&
        !(tagIdsByGuest.get(guest.id) ?? []).includes(tagFilter)
      ) {
        return false;
      }
      return true;
    });
    return list.sort((a, b) => {
      const va = sortValue(a, profiles.get(a.id), sort.key);
      const vb = sortValue(b, profiles.get(b.id), sort.key);
      const cmp =
        typeof va === "string" && typeof vb === "string"
          ? va.localeCompare(vb)
          : Number(va) - Number(vb);
      return sort.desc ? -cmp : cmp;
    });
  }, [
    guests,
    profiles,
    query,
    segmentFilter,
    nationalityFilter,
    propertyFilter,
    tagFilter,
    tagIdsByGuest,
    sort,
  ]);

  // Qualquer mudança de filtro/ordenação volta à primeira página.
  const signature = `${query}|${segmentFilter}|${nationalityFilter}|${propertyFilter}|${tagFilter}|${sort.key}|${sort.desc}`;
  const [lastSignature, setLastSignature] = useState(signature);
  if (signature !== lastSignature) {
    setLastSignature(signature);
    setPage(0);
  }

  const pageCount = Math.max(1, Math.ceil(filteredGuests.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageGuests = filteredGuests.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE,
  );

  const hasFilters =
    query !== "" ||
    !!segmentFilter ||
    nationalityFilter !== "" ||
    propertyFilter !== "" ||
    tagFilter !== "";

  function toggleSort(key: SortKey) {
    setSort((current) =>
      current.key === key
        ? { key, desc: !current.desc }
        : { key, desc: key !== "name" },
    );
  }

  function sortHeader(sortKey: SortKey, label: string, align?: "right") {
    const active = sort.key === sortKey;
    return (
      <th
        key={sortKey}
        className={`px-4 py-3 ${align === "right" ? "text-right" : ""}`}
      >
        <button
          type="button"
          onClick={() => toggleSort(sortKey)}
          className={`inline-flex items-center gap-1 uppercase ${
            active ? "text-action" : "hover:text-ink"
          }`}
          aria-label={`Ordenar por ${label}`}
        >
          {label}
          {active &&
            (sort.desc ? (
              <ArrowDown className="h-3 w-3" strokeWidth={2.5} />
            ) : (
              <ArrowUp className="h-3 w-3" strokeWidth={2.5} />
            ))}
        </button>
      </th>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 xl:flex-row">
        {guests.length > 0 && (
          <>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subdued"
                strokeWidth={2}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Pesquisar por nome, e-mail ou telefone…"
                className={`${selectClasses} w-full pl-9`}
              />
            </div>
            <select
              value={propertyFilter}
              onChange={(e) => setPropertyFilter(e.target.value)}
              aria-label="Filtrar por alojamento"
              className={selectClasses}
            >
              <option value="">Todos os alojamentos</option>
              {propertyNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <select
              value={nationalityFilter}
              onChange={(e) => setNationalityFilter(e.target.value)}
              aria-label="Filtrar por nacionalidade"
              className={selectClasses}
            >
              <option value="">Todas as nacionalidades</option>
              {nationalities.map((nationality) => (
                <option key={nationality} value={nationality}>
                  {nationality}
                </option>
              ))}
            </select>
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              aria-label="Filtrar por etiqueta"
              className={selectClasses}
            >
              <option value="">Todas as etiquetas</option>
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>
          </>
        )}
        <div className="flex shrink-0 gap-2">
          {guests.length > 0 && (
            <button
              type="button"
              onClick={() => exportCsv(filteredGuests, profiles)}
              title="Exportar os clientes filtrados para Excel (CSV)"
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border border-border bg-canvas px-4 text-body font-semibold text-ink transition-colors duration-fast ease-standard hover:border-action hover:text-action xl:flex-none"
            >
              <Download className="h-4 w-4" strokeWidth={2} />
              Exportar
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-action px-4 text-body font-semibold text-on-primary transition-colors duration-fast ease-standard hover:bg-action-hover xl:flex-none"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            Adicionar cliente
          </button>
        </div>
      </div>

      {guests.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-canvas py-16 text-center">
          <Users className="h-8 w-8 text-ink-subdued" strokeWidth={1.5} />
          <p className="text-body font-semibold text-ink">
            Ainda não tens clientes
          </p>
          <p className="max-w-sm text-body text-ink-subdued">
            Adiciona o primeiro cliente para começares a construir a tua base.
          </p>
        </div>
      ) : filteredGuests.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-canvas py-16 text-center">
          <Search className="h-8 w-8 text-ink-subdued" strokeWidth={1.5} />
          <p className="text-body font-semibold text-ink">
            Nenhum cliente encontrado
          </p>
          <p className="max-w-sm text-body text-ink-subdued">
            {hasFilters
              ? "Tenta ajustar a pesquisa ou os filtros."
              : "Adiciona clientes para os veres aqui."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-canvas shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border text-[10px] font-semibold uppercase tracking-wide text-ink-subdued">
                  {SORT_LABELS.map(({ key, label, align }) =>
                    sortHeader(key, label, align),
                  )}
                  <th className="px-4 py-3">Alojamentos</th>
                  {sortHeader("lastStay", "Estadia")}
                  {sortHeader("completeness", "Perfil")}
                  <th className="px-4 py-3">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageGuests.map((guest) => (
                  <GuestRow
                    key={guest.id}
                    guest={guest}
                    bookings={bookingsByGuest.get(guest.id) ?? []}
                    profile={profiles.get(guest.id)}
                    tags={(tagIdsByGuest.get(guest.id) ?? [])
                      .map((id) => tagsById.get(id))
                      .filter((t): t is CrmTag => !!t)}
                    onOpen={() => onOpen(guest.id)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-[12px] text-ink-subdued">
            <span className="font-mono">
              {currentPage * PAGE_SIZE + 1}–
              {currentPage * PAGE_SIZE + pageGuests.length} de{" "}
              {filteredGuests.length} clientes
            </span>
            {pageCount > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 0}
                  onClick={() => setPage(currentPage - 1)}
                  className="flex min-h-9 items-center gap-1 rounded-md border border-border px-3 font-semibold text-ink hover:bg-surface-1 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Anterior
                </button>
                <span className="font-mono">
                  {currentPage + 1} / {pageCount}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= pageCount - 1}
                  onClick={() => setPage(currentPage + 1)}
                  className="flex min-h-9 items-center gap-1 rounded-md border border-border px-3 font-semibold text-ink hover:bg-surface-1 disabled:opacity-40"
                >
                  Seguinte <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {modalOpen && <GuestFormModal onClose={() => setModalOpen(false)} />}
    </div>
  );
}
