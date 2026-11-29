// Preferências da faturação Moloni (partilhado entre servidor e cliente).

export const MOLONI_DOCUMENT_TYPES = ["FR", "FT"] as const;
export type MoloniDocumentType = (typeof MOLONI_DOCUMENT_TYPES)[number];

export const MOLONI_DOCUMENT_TYPE_LABELS: Record<MoloniDocumentType, string> = {
  FR: "Fatura-recibo (estadia já paga)",
  FT: "Fatura (pagamento registado à parte)",
};

export type MoloniSettings = {
  document_type: MoloniDocumentType;
  document_set_id: number | null;
  document_set_name: string | null;
  tax_id: number | null;
  vat_percentage: number;
  payment_method_id: number | null;
  // Criados/encontrados automaticamente na primeira fatura.
  product_id: number | null;
  consumer_customer_id: number | null;
  description: string;
  auto_issue: boolean;
  auto_issue_since: string | null;
  auto_email: boolean;
  auto_credit_note: boolean;
};

export const DEFAULT_MOLONI_SETTINGS: MoloniSettings = {
  document_type: "FR",
  document_set_id: null,
  document_set_name: null,
  tax_id: null,
  vat_percentage: 6,
  payment_method_id: null,
  product_id: null,
  consumer_customer_id: null,
  description:
    "Alojamento {alojamento} · {check_in} a {check_out} ({noites} noites) · Reserva {reserva}",
  auto_issue: false,
  auto_issue_since: null,
  auto_email: false,
  auto_credit_note: true,
};

export function normalizeMoloniSettings(raw: unknown): MoloniSettings {
  return {
    ...DEFAULT_MOLONI_SETTINGS,
    ...((raw ?? {}) as Partial<MoloniSettings>),
  };
}

export type MoloniOption = { id: number; name: string; value?: number };

export type MoloniOptions = {
  documentSets: MoloniOption[];
  taxes: MoloniOption[];
  paymentMethods: MoloniOption[];
};

export const INVOICING_PROVIDER_LABELS = {
  toconline: "TOC Online",
  moloni: "Moloni",
  invoicexpress: "InvoiceXpress",
} as const;
export type InvoicingProviderKey = keyof typeof INVOICING_PROVIDER_LABELS;
