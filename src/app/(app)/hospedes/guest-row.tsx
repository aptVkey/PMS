"use client";

import { useState } from "react";
import {
  Crown,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
} from "lucide-react";
import type { Guest } from "@/lib/guests";
import type { CrmTag } from "@/lib/crm";
import {
  CUSTOMER_SEGMENT_HINTS,
  CUSTOMER_SEGMENT_LABELS,
  CUSTOMER_SEGMENT_STYLES,
  EMAIL_KIND_LABELS,
  whatsappNumber,
  type CustomerProfile,
} from "@/lib/crm-metrics";
import { formatDateLabel } from "@/lib/date-utils";
import { formatCurrency, formatDecimal } from "@/lib/format";
import type { GuestBooking } from "./page";
import { GuestFormModal } from "./guest-form-modal";
import { ConfirmDeleteModal } from "./confirm-delete-modal";
import { ModalPortal } from "@/components/modal-portal";
import { TagChip } from "./crm-ui";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

// "há 3 meses", "há 1 ano" — para dar contexto às datas.
export function relativeDays(days: number | null): string {
  if (days === null) return "";
  if (days < 1) return "hoje";
  if (days < 31) return `há ${days} ${days === 1 ? "dia" : "dias"}`;
  const months = Math.round(days / 30.4);
  if (months < 12) return `há ${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.floor(days / 365);
  return `há ${years} ${years === 1 ? "ano" : "anos"}`;
}

export function CompletenessRing({ score }: { score: number }) {
  const radius = 9;
  const circumference = 2 * Math.PI * radius;
  const color =
    score >= 80
      ? "var(--color-success)"
      : score >= 40
        ? "var(--color-highlight)"
        : "var(--color-error)";
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
        <circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke="var(--color-surface-2)"
          strokeWidth="3"
        />
        <circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(score / 100) * circumference} ${circumference}`}
          transform="rotate(-90 12 12)"
        />
      </svg>
      <span className="font-mono text-[11px] tabular-nums text-ink-muted">
        {score}%
      </span>
    </span>
  );
}

export function GuestRow({
  guest,
  bookings,
  profile,
  tags,
  onOpen,
}: {
  guest: Guest;
  bookings: GuestBooking[];
  profile: CustomerProfile | undefined;
  tags: CrmTag[];
  onOpen: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const whatsapp = whatsappNumber(guest.phone);
  const properties = profile?.properties ?? [];

  return (
    <>
      <tr
        onClick={(event) => {
          // A linha toda abre a ficha; botões, links e campos mantêm a sua ação.
          const target = event.target as HTMLElement;
          if (target.closest("a, button, input, select, textarea, label")) {
            return;
          }
          onOpen();
        }}
        title="Abrir ficha do cliente"
        className="cursor-pointer border-b border-border transition-colors duration-fast ease-standard last:border-0 hover:bg-surface-2/60"
      >
        {/* Cliente */}
        <td className="min-w-[240px] px-4 py-3">
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 font-mono text-[11px] font-semibold text-ink"
            >
              {initials(guest.name)}
              {profile?.vip && (
                <Crown
                  className="absolute -right-1 -top-1.5 h-3.5 w-3.5 text-highlight"
                  strokeWidth={2.5}
                />
              )}
            </span>
            <div className="min-w-0">
              <button
                type="button"
                onClick={onOpen}
                title="Abrir ficha do cliente"
                className="text-left text-body font-semibold text-ink hover:text-action"
              >
                {guest.name}
              </button>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {profile && (
                  <span
                    title={CUSTOMER_SEGMENT_HINTS[profile.segment]}
                    className={`rounded-pill px-2 py-0.5 text-[11px] font-semibold ${CUSTOMER_SEGMENT_STYLES[profile.segment]}`}
                  >
                    {CUSTOMER_SEGMENT_LABELS[profile.segment]}
                  </span>
                )}
                {profile?.vip && (
                  <span className="rounded-pill bg-highlight/15 px-2 py-0.5 text-[11px] font-semibold text-highlight-ink">
                    VIP
                  </span>
                )}
                {guest.nationality && (
                  <span className="text-[12px] text-ink-subdued">
                    {guest.nationality}
                  </span>
                )}
              </div>
              {tags.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {tags.map((tag) => (
                    <TagChip key={tag.id} tag={tag} />
                  ))}
                </div>
              )}
              {/* Contactos rápidos */}
              <div className="mt-1.5 flex items-center gap-1">
                {whatsapp && (
                  <a
                    href={`https://wa.me/${whatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                    title={`WhatsApp · ${guest.phone}`}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-ink-subdued hover:bg-success/15 hover:text-success"
                  >
                    <MessageCircle className="h-3.5 w-3.5" strokeWidth={2} />
                  </a>
                )}
                {guest.phone && (
                  <a
                    href={`tel:${guest.phone}`}
                    title={`Ligar · ${guest.phone}`}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-ink-subdued hover:bg-surface-2 hover:text-ink"
                  >
                    <Phone className="h-3.5 w-3.5" strokeWidth={2} />
                  </a>
                )}
                {guest.email && (
                  <a
                    href={`mailto:${guest.email}`}
                    title={`${EMAIL_KIND_LABELS[profile?.emailKind ?? "real"]} · ${guest.email}`}
                    className={`flex h-7 w-7 items-center justify-center rounded-md hover:bg-surface-2 ${
                      profile?.emailKind === "real"
                        ? "text-action"
                        : "text-ink-subdued/60"
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" strokeWidth={2} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </td>

        {/* Reservas */}
        <td className="whitespace-nowrap px-4 py-3 text-right">
          <p className="font-mono text-[13px] tabular-nums text-ink">
            {profile?.bookings ?? 0}
          </p>
          {profile && profile.cancelled > 0 && (
            <p className="text-[11px] text-error">
              {profile.cancelled}{" "}
              {profile.cancelled === 1 ? "cancelada" : "canceladas"}
            </p>
          )}
        </td>

        {/* LTV */}
        <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[13px] font-semibold tabular-nums text-ink">
          {profile && profile.ltv > 0 ? formatCurrency(profile.ltv) : "—"}
        </td>

        {/* AOV */}
        <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[13px] tabular-nums text-ink-muted">
          {profile && profile.aov > 0 ? formatCurrency(profile.aov) : "—"}
        </td>

        {/* Frequência */}
        <td className="whitespace-nowrap px-4 py-3 text-right">
          <p className="font-mono text-[13px] tabular-nums text-ink-muted">
            {profile && profile.bookings > 0
              ? `${formatDecimal(profile.frequencyPerYear, 1)}/ano`
              : "—"}
          </p>
          {profile?.avgDaysBetween != null && (
            <p className="text-[11px] text-ink-subdued">
              cada {profile.avgDaysBetween} dias
            </p>
          )}
        </td>

        {/* Alojamentos */}
        <td className="px-4 py-3">
          {properties.length === 0 ? (
            <span className="text-ink-subdued">—</span>
          ) : (
            <div className="flex max-w-[220px] flex-wrap gap-1">
              {properties.slice(0, 2).map((property) => (
                <span
                  key={property.name}
                  title={`${property.stays} ${property.stays === 1 ? "estadia" : "estadias"} · ${property.units.join(", ")}`}
                  className="truncate rounded-md border border-border bg-surface-1 px-2 py-0.5 text-[12px] text-ink-muted"
                >
                  {property.name}
                  {property.stays > 1 && (
                    <span className="ml-1 font-mono text-[10px] text-action">
                      ×{property.stays}
                    </span>
                  )}
                </span>
              ))}
              {properties.length > 2 && (
                <span className="rounded-md px-1.5 py-0.5 font-mono text-[11px] text-ink-subdued">
                  +{properties.length - 2}
                </span>
              )}
            </div>
          )}
        </td>

        {/* Estadia */}
        <td className="whitespace-nowrap px-4 py-3">
          {profile?.nextStay ? (
            <>
              <p className="text-[13px] text-aurora">
                {formatDateLabel(profile.nextStay)}
              </p>
              <p className="text-[11px] text-ink-subdued">próxima entrada</p>
            </>
          ) : profile?.lastStay ? (
            <>
              <p className="text-[13px] text-ink-muted">
                {formatDateLabel(profile.lastStay)}
              </p>
              <p className="text-[11px] text-ink-subdued">
                {relativeDays(profile.daysSinceLastStay)}
              </p>
            </>
          ) : (
            <span className="text-ink-subdued">—</span>
          )}
        </td>

        {/* Perfil */}
        <td
          className="whitespace-nowrap px-4 py-3"
          title={
            profile && profile.completeness.missing.length > 0
              ? `Em falta: ${profile.completeness.missing.join(", ")}`
              : "Perfil completo"
          }
        >
          <CompletenessRing score={profile?.completeness.score ?? 0} />
        </td>

        {/* Ações */}
        <td className="whitespace-nowrap px-4 py-3">
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label="Editar cliente"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-ink transition-colors duration-fast ease-standard hover:bg-surface-1"
            >
              <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => setDeleting(true)}
              aria-label="Eliminar cliente"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-error transition-colors duration-fast ease-standard hover:bg-error/10"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
        </td>
      </tr>

      <ModalPortal>
        {editing && (
          <GuestFormModal
            guest={guest}
            bookings={bookings}
            onClose={() => setEditing(false)}
          />
        )}
        {deleting && (
          <ConfirmDeleteModal
            guest={guest}
            onClose={() => setDeleting(false)}
          />
        )}
      </ModalPortal>
    </>
  );
}
