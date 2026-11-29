// Preferências da faturação InvoiceXpress (partilhado entre servidor e
// cliente).

export const IX_DOCUMENT_TYPES = ["FR", "FT"] as const;
export type IxDocumentType = (typeof IX_DOCUMENT_TYPES)[number];

export const IX_DOCUMENT_TYPE_LABELS: Record<IxDocumentType, string> = {
  FR: "Fatura-recibo (estadia já paga)",
  FT: "Fatura (pagamento registado à parte)",
};

export type IxSettings = {
  document_type: IxDocumentType;
  sequence_id: number | null;
  sequence_name: string | null;
  // Nome da taxa na conta InvoiceXpress (ex.: "IVA6") e a percentagem.
  tax_name: string | null;
  vat_percentage: number;
  description: string;
  auto_issue: boolean;
  auto_issue_since: string | null;
  auto_email: boolean;
  auto_credit_note: boolean;
};

export const DEFAULT_IX_SETTINGS: IxSettings = {
  document_type: "FR",
  sequence_id: null,
  sequence_name: null,
  tax_name: null,
  vat_percentage: 6,
  description:
    "Alojamento {alojamento} · {check_in} a {check_out} ({noites} noites) · Reserva {reserva}",
  auto_issue: false,
  auto_issue_since: null,
  auto_email: false,
  auto_credit_note: true,
};

export function normalizeIxSettings(raw: unknown): IxSettings {
  return { ...DEFAULT_IX_SETTINGS, ...((raw ?? {}) as Partial<IxSettings>) };
}

export type IxOptions = {
  sequences: { id: number; name: string; isDefault: boolean }[];
  taxes: { id: number; name: string; value: number }[];
};
