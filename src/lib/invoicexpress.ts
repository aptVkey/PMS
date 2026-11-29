import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { readIntegrationSecret } from "@/lib/integrations";
import {
  describeInvoiceLine,
  isValidPortugueseNif,
  type InvoiceInput,
} from "@/lib/toconline";
import {
  normalizeIxSettings,
  type IxOptions,
  type IxSettings,
} from "@/lib/invoicexpress-config";

// Cliente da API InvoiceXpress v3 (https://docs.invoicexpress.com/v3).
//
// Autenticação por api_key na query string (guardada cifrada no Vault).
// Documentos: cria-se em rascunho e finaliza-se com change-state. O
// proprietary_uid garante que repetir o pedido devolve o mesmo documento em
// vez de criar um segundo (proteção contra faturas em duplicado).

export const IX_API_KEY = "invoicexpress_api_key";
const API = "https://api-v3.app.invoicexpress.com/api/v3";

type Result<T> = { success: true; data: T } | { success: false; error: string };

export type IxConfig = {
  apiKey: string;
  settings: IxSettings;
  // Só para testes locais: outro endereço base.
  test?: { apiUrl: string };
};

export async function loadIxConfig(): Promise<IxConfig | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const [{ data: row }, apiKey] = await Promise.all([
    admin
      .from("integration_settings")
      .select("invoicexpress_settings")
      .eq("id", true)
      .maybeSingle(),
    readIntegrationSecret(IX_API_KEY),
  ]);
  if (!apiKey) return null;
  return { apiKey, settings: normalizeIxSettings(row?.invoicexpress_settings) };
}

function ixError(body: unknown, status: number): string {
  const errors = (body as { errors?: { error?: string }[] } | null)?.errors;
  const detail = errors
    ?.map((e) => e.error)
    .filter(Boolean)
    .join(" · ");
  if (detail) return `InvoiceXpress: ${detail}`;
  if (status === 401) return "A InvoiceXpress recusou a chave de API.";
  return `A InvoiceXpress devolveu um erro (${status}).`;
}

async function ixRequest<T = unknown>(
  config: IxConfig,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<Result<T> & { status?: number }> {
  try {
    const url = new URL(`${config.test?.apiUrl ?? API}${path}`);
    url.searchParams.set("api_key", config.apiKey);
    const response = await fetch(url, {
      method: init.method ?? "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
    const json = (await response.json().catch(() => null)) as T | null;
    if (!response.ok) {
      return { success: false, error: ixError(json, response.status) };
    }
    return { success: true, data: json as T, status: response.status };
  } catch {
    return { success: false, error: "Sem ligação à InvoiceXpress." };
  }
}

// ---------- Opções da conta ----------

export async function loadIxOptions(
  config: IxConfig,
): Promise<Result<IxOptions>> {
  const [sequences, taxes] = await Promise.all([
    ixRequest<{
      sequences?: {
        id: number;
        serie_name: string;
        is_default?: boolean;
        archived?: boolean;
      }[];
    }>(config, "/sequences?archived=false&per_page=50"),
    ixRequest<{ taxes?: { id: number; name: string; value: number }[] }>(
      config,
      "/taxes",
    ),
  ]);
  if (!sequences.success) return sequences;
  if (!taxes.success) return taxes;
  return {
    success: true,
    data: {
      sequences: (sequences.data.sequences ?? [])
        .filter((s) => !s.archived)
        .map((s) => ({
          id: s.id,
          name: s.serie_name,
          isDefault: Boolean(s.is_default),
        })),
      taxes: (taxes.data.taxes ?? []).map((t) => ({
        id: t.id,
        name: t.name,
        value: Number(t.value),
      })),
    },
  };
}

// Valida a chave lendo as séries e as taxas.
export async function verifyIxKey(apiKey: string): Promise<Result<IxOptions>> {
  return loadIxOptions({ apiKey, settings: normalizeIxSettings({}) });
}

// ---------- Documentos ----------

type IxType = "invoices" | "invoice_receipts" | "credit_notes";
const WRAPPER: Record<IxType, string> = {
  invoices: "invoice",
  invoice_receipts: "invoice_receipt",
  credit_notes: "credit_note",
};
const CODE: Record<IxType, string> = {
  invoices: "FT",
  invoice_receipts: "FR",
  credit_notes: "NC",
};

type IxDocument = {
  id: number;
  status?: string;
  sequence_number?: string;
  inverted_sequence_number?: string;
};

const netPrice = (total: number, vat: number) =>
  Math.round((total / (1 + vat / 100)) * 1_000_000) / 1_000_000;
const today = () => new Date().toISOString().slice(0, 10);

const regionNames = new Intl.DisplayNames(["pt-PT"], { type: "region" });
function countryName(iso: string): string {
  if (iso.startsWith("PT")) return "Portugal";
  try {
    return regionNames.of(iso.slice(0, 2)) ?? iso;
  } catch {
    return iso;
  }
}

function clientFor(input: InvoiceInput) {
  const country = (input.customer.country || "PT").toUpperCase();
  const nif = input.customer.taxNumber?.replace(/\s/g, "") || "";
  const validNif =
    nif && (!country.startsWith("PT") || isValidPortugueseNif(nif));
  // Sem NIF válido, o documento sai para Consumidor Final (omitir o cliente).
  if (!validNif) return undefined;
  return {
    name: input.customer.name.slice(0, 100),
    fiscal_id: nif,
    ...(input.customer.address ? { address: input.customer.address } : {}),
    ...(input.customer.postcode
      ? { postal_code: input.customer.postcode }
      : {}),
    ...(input.customer.city ? { city: input.customer.city } : {}),
    // A InvoiceXpress identifica o país pelo nome (em português).
    country: countryName(country),
  };
}

function itemFor(config: IxConfig, input: InvoiceInput) {
  return {
    // name: máx. 60 caracteres; description: máx. 200 (regras da API).
    name: "Alojamento",
    description: describeInvoiceLine(config.settings.description, input).slice(
      0,
      200,
    ),
    unit_price: netPrice(
      Math.round(input.total * 100) / 100,
      config.settings.vat_percentage,
    ),
    quantity: "1",
    tax: { name: config.settings.tax_name },
  };
}

async function createAndFinalize(
  config: IxConfig,
  type: IxType,
  document: Record<string, unknown>,
  uid: string,
): Promise<Result<{ id: string; documentNo: string | null }>> {
  const key = WRAPPER[type];
  const created = await ixRequest<Record<string, IxDocument>>(
    config,
    `/${type}`,
    {
      method: "POST",
      body: {
        proprietary_uid: uid,
        [key]: { ...document, proprietary_uid: uid },
      },
    },
  );
  if (!created.success) return created;
  const doc = created.data[key];
  if (!doc?.id) {
    return {
      success: false,
      error:
        "A InvoiceXpress aceitou o pedido mas não devolveu o documento. Confirma na InvoiceXpress antes de voltar a emitir.",
    };
  }

  // Já finalizado (ex.: pedido repetido com o mesmo proprietary_uid).
  let final = doc;
  if (doc.status === "draft" || !doc.status) {
    const changed = await ixRequest<Record<string, IxDocument>>(
      config,
      `/${type}/${doc.id}/change-state.json`,
      { method: "PUT", body: { [key]: { state: "finalized" } } },
    );
    if (!changed.success) {
      return {
        success: false,
        error: `${changed.error} (o documento ficou em rascunho na InvoiceXpress)`,
      };
    }
    final = changed.data[key] ?? doc;
  }
  const number = final.sequence_number ?? doc.sequence_number;
  return {
    success: true,
    data: {
      id: `${type}:${doc.id}`,
      documentNo: number ? `${CODE[type]} ${number}` : null,
    },
  };
}

// O id guardado é "<tipo>:<id>" (a API precisa do tipo em todos os caminhos).
function parseId(stored: string): { type: IxType; id: string } {
  const [type, id] = stored.split(":");
  return type && id
    ? { type: type as IxType, id }
    : { type: "invoices", id: stored };
}

function checkReady(config: IxConfig): string | null {
  if (!config.settings.tax_name)
    return "Escolhe a taxa de IVA da InvoiceXpress em Integrações.";
  return null;
}

export async function createIxInvoice(
  config: IxConfig,
  input: InvoiceInput,
): Promise<
  Result<{ id: string; documentNo: string | null; documentType: string }>
> {
  const notReady = checkReady(config);
  if (notReady) return { success: false, error: notReady };
  const type: IxType =
    config.settings.document_type === "FR" ? "invoice_receipts" : "invoices";
  const client = clientFor(input);
  const result = await createAndFinalize(
    config,
    type,
    {
      date: today(),
      due_date: today(),
      reference: input.bookingCode,
      observations: `Reserva ${input.bookingCode}`,
      ...(config.settings.sequence_id
        ? { sequence_id: config.settings.sequence_id }
        : {}),
      ...(client ? { client } : {}),
      items: [itemFor(config, input)],
    },
    `noctiva-${input.idempotencyKey ?? input.bookingCode}-${type}`,
  );
  return result.success
    ? {
        success: true,
        data: { ...result.data, documentType: config.settings.document_type },
      }
    : result;
}

export async function createIxCreditNote(
  config: IxConfig,
  input: InvoiceInput,
  parentStoredId: string,
): Promise<Result<{ id: string; documentNo: string | null }>> {
  const notReady = checkReady(config);
  if (notReady) return { success: false, error: notReady };
  const parent = parseId(parentStoredId);
  return createAndFinalize(
    config,
    "credit_notes",
    {
      date: today(),
      due_date: today(),
      reference: input.bookingCode,
      observations: `Anulação — reserva ${input.bookingCode} cancelada.`,
      owner_invoice_id: Number(parent.id),
      ...(config.settings.sequence_id
        ? { sequence_id: config.settings.sequence_id }
        : {}),
      items: [itemFor(config, input)],
    },
    `noctiva-${input.bookingCode}-credit-${parent.id}`,
  );
}

// O PDF pode demorar a ser gerado (202): tenta durante ~6 segundos.
export async function ixDocumentPdfUrl(
  config: IxConfig,
  storedId: string,
): Promise<Result<string>> {
  const { type, id } = parseId(storedId);
  for (let attempt = 0; attempt < 6; attempt++) {
    const result = await ixRequest<{ pdf?: { url?: string } }>(
      config,
      `/${type}/${id}/pdf`,
    );
    if (!result.success) return result;
    if (result.data.pdf?.url)
      return { success: true, data: result.data.pdf.url };
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return {
    success: false,
    error:
      "A InvoiceXpress ainda está a gerar o PDF. Tenta de novo daqui a pouco.",
  };
}

export async function emailIxDocument(
  config: IxConfig,
  storedId: string,
  to: string,
  subject: string,
): Promise<Result<true>> {
  const { type, id } = parseId(storedId);
  const result = await ixRequest(config, `/${type}/${id}/send`, {
    method: "POST",
    body: {
      send: {
        to,
        subject,
        body: "Olá,\n\nSegue em anexo o documento da sua estadia. Obrigado!\n\nHello,\n\nPlease find attached the document for your stay. Thank you!",
      },
    },
  });
  return result.success ? { success: true, data: true } : result;
}
