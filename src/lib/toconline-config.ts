// Preferências da faturação TOC Online (partilhado entre servidor e cliente).

export const TOC_DOCUMENT_TYPES = ["FR", "FT"] as const;
export type TocDocumentType = (typeof TOC_DOCUMENT_TYPES)[number];

export const TOC_DOCUMENT_TYPE_LABELS: Record<TocDocumentType, string> = {
  FR: "Fatura-recibo (estadia já paga)",
  FT: "Fatura (pagamento registado à parte)",
};

// Meios de pagamento aceites pela TOC Online / SAF-T.
export const TOC_PAYMENT_MECHANISMS = [
  "TR",
  "CC",
  "DC",
  "MB",
  "MO",
  "OU",
] as const;
export type TocPaymentMechanism = (typeof TOC_PAYMENT_MECHANISMS)[number];

export const TOC_PAYMENT_MECHANISM_LABELS: Record<TocPaymentMechanism, string> =
  {
    TR: "Transferência bancária",
    CC: "Cartão de crédito",
    DC: "Cartão de débito",
    MB: "Referência Multibanco",
    MO: "Numerário",
    OU: "Outro (ex.: plataforma)",
  };

// Taxas de IVA de Portugal continental: código SAF-T por percentagem.
export const TOC_VAT_RATES = [
  { percentage: 6, code: "RED", label: "6% — taxa reduzida (alojamento)" },
  { percentage: 13, code: "INT", label: "13% — taxa intermédia" },
  { percentage: 23, code: "NOR", label: "23% — taxa normal" },
] as const;

export type TocSettings = {
  document_type: TocDocumentType;
  series_id: string | null;
  series_prefix: string | null;
  vat_percentage: number;
  item_code: string;
  payment_mechanism: TocPaymentMechanism;
  // Variáveis: {alojamento} {unidade} {check_in} {check_out} {noites} {reserva}
  description: string;
  auto_issue: boolean;
  // Momento em que a emissão automática foi ligada: só reservas concluídas
  // depois disto são faturadas (nunca o histórico antigo).
  auto_issue_since: string | null;
  auto_email: boolean;
  auto_credit_note: boolean;
};

export const DEFAULT_TOC_SETTINGS: TocSettings = {
  document_type: "FR",
  series_id: null,
  series_prefix: null,
  vat_percentage: 6,
  item_code: "",
  payment_mechanism: "TR",
  description:
    "Alojamento {alojamento} · {check_in} a {check_out} ({noites} noites) · Reserva {reserva}",
  auto_issue: false,
  auto_issue_since: null,
  auto_email: false,
  auto_credit_note: true,
};

export function normalizeTocSettings(raw: unknown): TocSettings {
  const value = (raw ?? {}) as Partial<TocSettings>;
  return { ...DEFAULT_TOC_SETTINGS, ...value };
}

export const TOC_DEFAULT_REDIRECT_URL = "https://oauth.pstmn.io/v1/callback";

// NIF genérico de "Consumidor final" aceite pela AT.
export const CONSUMIDOR_FINAL_NIF = "999999990";

export type BookingInvoice = {
  id: string;
  booking_id: string;
  provider: "toconline" | "moloni" | "invoicexpress";
  kind: "invoice" | "credit_note";
  document_type: string;
  toc_document_id: string | null;
  document_no: string | null;
  total: number;
  status: "issued" | "error";
  error: string | null;
  parent_id: string | null;
  emailed_at: string | null;
  created_at: string;
};
