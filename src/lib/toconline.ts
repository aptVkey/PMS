import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { readIntegrationSecret } from "@/lib/integrations";
import {
  CONSUMIDOR_FINAL_NIF,
  TOC_DEFAULT_REDIRECT_URL,
  TOC_VAT_RATES,
  normalizeTocSettings,
  type TocSettings,
} from "@/lib/toconline-config";

// Cliente da API TOC Online (https://api-docs.toconline.pt).
//
// Autenticação OAuth em dois passos, feita toda no servidor:
//   1. GET  OAUTH_URL/auth  → 302 com o "code" no header Location (o redirect
//      não é seguido — é assim que a TOC Online documenta o fluxo);
//   2. POST OAUTH_URL/token (Basic client_id:secret) → access_token (4 h).
// O token fica em memória e renova-se sozinho; se a API devolver 401, pede-se
// um novo e repete-se o pedido uma vez.

export const TOC_CLIENT_ID = "toconline_client_id";
export const TOC_CLIENT_SECRET = "toconline_client_secret";

export type TocConfig = {
  clientId: string;
  clientSecret: string;
  oauthUrl: string;
  apiUrl: string;
  redirectUrl: string;
  settings: TocSettings;
};

type Result<T> = { success: true; data: T } | { success: false; error: string };

const trimSlash = (url: string) => url.trim().replace(/\/+$/, "");

// O API_URL pode vir com ou sem "/api" no fim; os caminhos usados aqui
// começam sempre por "/api/".
function apiBase(url: string): string {
  return trimSlash(url).replace(/\/api$/, "");
}

export async function loadTocConfig(): Promise<TocConfig | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const [{ data: row }, clientId, clientSecret] = await Promise.all([
    admin
      .from("integration_settings")
      .select(
        "toconline_oauth_url, toconline_api_url, toconline_redirect_url, toconline_settings",
      )
      .eq("id", true)
      .maybeSingle(),
    readIntegrationSecret(TOC_CLIENT_ID),
    readIntegrationSecret(TOC_CLIENT_SECRET),
  ]);
  if (
    !row?.toconline_oauth_url ||
    !row?.toconline_api_url ||
    !clientId ||
    !clientSecret
  ) {
    return null;
  }
  return {
    clientId,
    clientSecret,
    oauthUrl: trimSlash(row.toconline_oauth_url),
    apiUrl: apiBase(row.toconline_api_url),
    redirectUrl: row.toconline_redirect_url || TOC_DEFAULT_REDIRECT_URL,
    settings: normalizeTocSettings(row.toconline_settings),
  };
}

// ---------- Autenticação ----------

let tokenCache: { key: string; token: string; expiresAt: number } | null = null;
// Pedidos em paralelo partilham o mesmo pedido de token.
let tokenInFlight: { key: string; promise: Promise<Result<string>> } | null =
  null;

async function requestToken(
  config: Pick<
    TocConfig,
    "clientId" | "clientSecret" | "oauthUrl" | "redirectUrl"
  >,
): Promise<Result<string>> {
  try {
    const authUrl = new URL(`${config.oauthUrl}/auth`);
    authUrl.searchParams.set("client_id", config.clientId);
    authUrl.searchParams.set("redirect_uri", config.redirectUrl);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "commercial");

    const authResponse = await fetch(authUrl, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      redirect: "manual",
      cache: "no-store",
    });
    const location = authResponse.headers.get("location");
    const code = location
      ? new URL(location, config.oauthUrl).searchParams.get("code")
      : null;
    if (!code) {
      return {
        success: false,
        error:
          authResponse.status === 401 || authResponse.status === 400
            ? "A TOC Online recusou o Client ID. Confirma os dados da API."
            : "Não foi possível autenticar na TOC Online (sem código de autorização). Confirma o endereço OAuth e o Client ID.",
      };
    }

    const basic = Buffer.from(
      `${config.clientId}:${config.clientSecret}`,
    ).toString("base64");
    const tokenResponse = await fetch(`${config.oauthUrl}/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        Authorization: `Basic ${basic}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        scope: "commercial",
      }),
      cache: "no-store",
    });
    const json = (await tokenResponse.json().catch(() => null)) as {
      access_token?: string;
      expires_in?: number;
    } | null;
    if (!tokenResponse.ok || !json?.access_token) {
      return {
        success: false,
        error:
          "A TOC Online recusou o segredo (Client Secret). Confirma os dados da API.",
      };
    }
    tokenCache = {
      key: `${config.oauthUrl}|${config.clientId}`,
      token: json.access_token,
      // Margem de 5 minutos antes de expirar.
      expiresAt: Date.now() + ((json.expires_in ?? 14_400) - 300) * 1000,
    };
    return { success: true, data: json.access_token };
  } catch {
    return {
      success: false,
      error:
        "Não foi possível contactar a TOC Online. Confirma os endereços OAuth e API.",
    };
  }
}

async function accessToken(
  config: TocConfig,
  forceNew = false,
): Promise<Result<string>> {
  const key = `${config.oauthUrl}|${config.clientId}`;
  if (
    !forceNew &&
    tokenCache &&
    tokenCache.key === key &&
    tokenCache.expiresAt > Date.now()
  ) {
    return { success: true, data: tokenCache.token };
  }
  if (!forceNew && tokenInFlight?.key === key) return tokenInFlight.promise;
  const promise = requestToken(config).finally(() => {
    if (tokenInFlight?.promise === promise) tokenInFlight = null;
  });
  tokenInFlight = { key, promise };
  return promise;
}

// ---------- Pedidos ----------

function tocErrorMessage(body: unknown, status: number): string {
  const errors = (body as { errors?: { detail?: string }[] } | null)?.errors;
  const detail = errors
    ?.map((e) => e.detail)
    .filter(Boolean)
    .join(" ");
  if (detail) return `TOC Online: ${detail}`;
  if (status === 402 || status === 403) {
    return "A TOC Online recusou o pedido (licença ou permissões da empresa).";
  }
  return `A TOC Online devolveu um erro (${status}).`;
}

export async function tocRequest<T = unknown>(
  config: TocConfig,
  path: string,
  init: { method?: string; body?: unknown } = {},
  retried = false,
): Promise<Result<T>> {
  const token = await accessToken(config, retried);
  if (!token.success) return token;
  try {
    const response = await fetch(`${config.apiUrl}${path}`, {
      method: init.method ?? "GET",
      headers: {
        "Content-Type": "application/vnd.api+json",
        Accept: "application/json",
        Authorization: `Bearer ${token.data}`,
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
    if (response.status === 401 && !retried) {
      return tocRequest(config, path, init, true);
    }
    const body = (await response.json().catch(() => null)) as T | null;
    if (!response.ok) {
      return { success: false, error: tocErrorMessage(body, response.status) };
    }
    return { success: true, data: body as T };
  } catch {
    return { success: false, error: "Sem ligação à TOC Online." };
  }
}

// ---------- Séries e ligação ----------

export type TocSeries = { id: string; prefix: string; documentType: string };

type JsonApiList = {
  data?: { id: string | number; attributes?: Record<string, unknown> }[];
};

export async function listTocSeries(
  config: TocConfig,
  documentType: string,
): Promise<Result<TocSeries[]>> {
  const result = await tocRequest<JsonApiList>(
    config,
    `/api/commercial_document_series?filter[document_type]=${encodeURIComponent(documentType)}&page[size]=100`,
  );
  if (!result.success) return result;
  return {
    success: true,
    data: (result.data.data ?? []).map((row) => ({
      id: String(row.id),
      prefix: String(row.attributes?.prefix ?? row.id),
      documentType,
    })),
  };
}

// Verifica credenciais e endereços: obtém um token e lê as séries.
export async function verifyTocCredentials(input: {
  clientId: string;
  clientSecret: string;
  oauthUrl: string;
  apiUrl: string;
  redirectUrl: string;
}): Promise<Result<{ series: TocSeries[] }>> {
  tokenCache = null;
  tokenInFlight = null;
  const config: TocConfig = {
    ...input,
    oauthUrl: trimSlash(input.oauthUrl),
    apiUrl: apiBase(input.apiUrl),
    settings: normalizeTocSettings({}),
  };
  const [fr, ft] = await Promise.all([
    listTocSeries(config, "FR"),
    listTocSeries(config, "FT"),
  ]);
  if (!fr.success) return fr;
  return {
    success: true,
    data: { series: [...fr.data, ...(ft.success ? ft.data : [])] },
  };
}

// ---------- NIF ----------

// Validação do NIF português (algarismo de controlo, módulo 11).
export function isValidPortugueseNif(value: string): boolean {
  const nif = value.replace(/\s/g, "");
  if (
    !/^[125689]\d{8}$/.test(nif) &&
    !/^(45|70|71|72|74|75|77|79|90|91|98|99)\d{7}$/.test(nif)
  ) {
    return false;
  }
  const digits = nif.split("").map(Number);
  const sum = digits
    .slice(0, 8)
    .reduce((total, digit, index) => total + digit * (9 - index), 0);
  const check = 11 - (sum % 11);
  return digits[8] === (check >= 10 ? 0 : check);
}

// ---------- Documentos ----------

export type InvoiceInput = {
  bookingCode: string;
  // Chave única desta emissão (softwares com proteção contra duplicados).
  idempotencyKey?: string;
  propertyName: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  total: number;
  customer: {
    name: string;
    taxNumber: string | null;
    address: string | null;
    postcode: string | null;
    city: string | null;
    country: string | null;
  };
};

export function describeInvoiceLine(
  template: string,
  input: InvoiceInput,
): string {
  const date = (iso: string) => iso.split("-").reverse().join("/");
  return template
    .replaceAll("{alojamento}", input.propertyName)
    .replaceAll("{unidade}", input.roomName)
    .replaceAll("{check_in}", date(input.checkIn))
    .replaceAll("{check_out}", date(input.checkOut))
    .replaceAll("{noites}", String(input.nights))
    .replaceAll("{reserva}", input.bookingCode)
    .slice(0, 200);
}

type CreatedDocument = { id: string; documentNo: string | null };

function parseCreated(body: unknown): CreatedDocument | null {
  const root = body as Record<string, unknown> | null;
  const data = (root?.data ?? root) as Record<string, unknown> | null;
  const attributes = (data?.attributes ?? data) as Record<
    string,
    unknown
  > | null;
  const id = data?.id ?? attributes?.id;
  if (id === undefined || id === null) return null;
  const documentNo =
    (attributes?.document_no as string | undefined) ??
    (attributes?.documentNo as string | undefined) ??
    null;
  return { id: String(id), documentNo };
}

async function documentNumber(
  config: TocConfig,
  id: string,
): Promise<string | null> {
  const result = await tocRequest<{
    data?: { attributes?: { document_no?: string } };
    document_no?: string;
  }>(config, `/api/v1/commercial_sales_documents/${encodeURIComponent(id)}`);
  if (!result.success) return null;
  return (
    result.data.data?.attributes?.document_no ?? result.data.document_no ?? null
  );
}

function documentBody(
  config: TocConfig,
  input: InvoiceInput,
  documentType: string,
  extra: Record<string, unknown> = {},
) {
  const { settings } = config;
  const vat =
    TOC_VAT_RATES.find((rate) => rate.percentage === settings.vat_percentage) ??
    TOC_VAT_RATES[0];
  const taxNumber = input.customer.taxNumber?.replace(/\s/g, "") || null;
  const isPortuguese =
    !input.customer.country || input.customer.country === "PT";

  return {
    document_type: documentType,
    ...(settings.series_id && documentType === settings.document_type
      ? { document_series_id: Number(settings.series_id) || settings.series_id }
      : {}),
    customer_business_name: input.customer.name.slice(0, 100),
    customer_tax_registration_number:
      taxNumber && (!isPortuguese || isValidPortugueseNif(taxNumber))
        ? taxNumber
        : CONSUMIDOR_FINAL_NIF,
    ...(input.customer.address
      ? { customer_address_detail: input.customer.address }
      : {}),
    ...(input.customer.postcode
      ? { customer_postcode: input.customer.postcode }
      : {}),
    ...(input.customer.city ? { customer_city: input.customer.city } : {}),
    customer_country: input.customer.country || "PT",
    // Os valores das reservas já incluem IVA.
    vat_included_prices: true,
    payment_mechanism: settings.payment_mechanism,
    external_reference: input.bookingCode,
    lines: [
      {
        item_type: "Service",
        ...(settings.item_code ? { item_code: settings.item_code } : {}),
        description: describeInvoiceLine(settings.description, input),
        quantity: 1,
        unit_price: Math.round(input.total * 100) / 100,
        tax_code: vat.code,
        tax_percentage: vat.percentage,
        tax_country_region: "PT",
      },
    ],
    ...extra,
  };
}

async function createDocument(
  config: TocConfig,
  body: unknown,
): Promise<Result<CreatedDocument>> {
  const result = await tocRequest(
    config,
    "/api/v1/commercial_sales_documents",
    {
      method: "POST",
      body,
    },
  );
  if (!result.success) return result;
  const created = parseCreated(result.data);
  if (!created) {
    return {
      success: false,
      error:
        "A TOC Online aceitou o pedido mas não devolveu o documento. Confirma na TOC Online antes de voltar a emitir.",
    };
  }
  if (!created.documentNo) {
    created.documentNo = await documentNumber(config, created.id);
  }
  return { success: true, data: created };
}

export async function createTocInvoice(
  config: TocConfig,
  input: InvoiceInput,
): Promise<Result<CreatedDocument & { documentType: string }>> {
  const documentType = config.settings.document_type;
  const result = await createDocument(
    config,
    documentBody(config, input, documentType),
  );
  return result.success
    ? { success: true, data: { ...result.data, documentType } }
    : result;
}

export async function createTocCreditNote(
  config: TocConfig,
  input: InvoiceInput,
  parent: { tocId: string; documentNo: string | null },
): Promise<Result<CreatedDocument>> {
  return createDocument(
    config,
    documentBody(config, input, "NC", {
      parent_documents_ids: [Number(parent.tocId) || parent.tocId],
      ...(parent.documentNo
        ? { parent_document_reference: parent.documentNo }
        : {}),
      notes: `Anulação da ${parent.documentNo ?? "fatura"} — reserva ${input.bookingCode} cancelada.`,
    }),
  );
}

// Link público (temporário) do PDF de um documento.
export async function tocDocumentPdfUrl(
  config: TocConfig,
  tocId: string,
): Promise<Result<string>> {
  const result = await tocRequest<{
    data?: {
      attributes?: {
        url?: { scheme?: string; host?: string; port?: number; path?: string };
      };
    };
  }>(
    config,
    `/api/url_for_print/${encodeURIComponent(tocId)}?filter[type]=Document`,
  );
  if (!result.success) return result;
  const url = result.data.data?.attributes?.url;
  if (!url?.host || !url.path) {
    return { success: false, error: "A TOC Online não devolveu o PDF." };
  }
  const port = url.port && url.port !== 443 ? `:${url.port}` : "";
  return {
    success: true,
    data: `${url.scheme ?? "https"}://${url.host}${port}${url.path}`,
  };
}

// Envio do documento por email, pela própria TOC Online.
export async function emailTocDocument(
  config: TocConfig,
  tocId: string,
  to: string,
  subject: string,
  fromName: string,
): Promise<Result<true>> {
  const result = await tocRequest(config, "/api/email/document", {
    method: "PATCH",
    body: {
      data: {
        type: "email/document",
        id: Number(tocId) || tocId,
        attributes: {
          type: "Document",
          to_email: to,
          subject,
          from_name: fromName,
        },
      },
    },
  });
  return result.success ? { success: true, data: true } : result;
}
