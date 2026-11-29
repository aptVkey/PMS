import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { readIntegrationSecret } from "@/lib/integrations";
import {
  isValidPortugueseNif,
  describeInvoiceLine,
  type InvoiceInput,
} from "@/lib/toconline";
import { CONSUMIDOR_FINAL_NIF } from "@/lib/toconline-config";
import {
  normalizeMoloniSettings,
  type MoloniOptions,
  type MoloniSettings,
} from "@/lib/moloni-config";

// Cliente da API Moloni (https://www.moloni.pt/dev/).
//
// Autenticação OAuth 2.0 pelo fluxo "aplicações web": o utilizador entra no
// próprio site do Moloni (a password nunca passa pela Noctiva) e o Moloni
// devolve um código que trocamos por access_token (1 h) + refresh_token
// (14 dias). Os tokens ficam cifrados no Vault; o access_token renova-se
// sozinho e cada renovação dá um refresh_token novo.
//
// Todos os pedidos são POST para https://api.moloni.pt/v1/<módulo>/<método>/
// com ?access_token=…&json=true e o corpo em JSON.

export const MOLONI_CLIENT_SECRET = "moloni_client_secret";
export const MOLONI_ACCESS_TOKEN = "moloni_access_token";
export const MOLONI_REFRESH_TOKEN = "moloni_refresh_token";

const API = "https://api.moloni.pt/v1";
const AUTHORIZE_URL = "https://www.moloni.pt/ac/root/oauth/";
const PRODUCT_REFERENCE = "NOCTIVA-ALOJ";

type Result<T> = { success: true; data: T } | { success: false; error: string };
type Admin = NonNullable<ReturnType<typeof createAdminClient>>;

export type MoloniConfig = {
  clientId: string;
  clientSecret: string;
  companyId: number | null;
  settings: MoloniSettings;
  // Só para testes locais: token e endereço fixos, sem gravar nada.
  test?: { accessToken: string; apiUrl: string };
};

export function moloniRedirectUri(appUrl: string): string {
  return `${appUrl.replace(/\/+$/, "")}/api/moloni/callback`;
}

export function moloniAuthorizeUrl(clientId: string, redirectUri: string) {
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  return url.toString();
}

export async function loadMoloniConfig(): Promise<MoloniConfig | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const [{ data: row }, clientSecret] = await Promise.all([
    admin
      .from("integration_settings")
      .select("moloni_client_id, moloni_company_id, moloni_settings")
      .eq("id", true)
      .maybeSingle(),
    readIntegrationSecret(MOLONI_CLIENT_SECRET),
  ]);
  if (!row?.moloni_client_id || !clientSecret) return null;
  return {
    clientId: row.moloni_client_id,
    clientSecret,
    companyId: row.moloni_company_id ? Number(row.moloni_company_id) : null,
    settings: normalizeMoloniSettings(row.moloni_settings),
  };
}

// ---------- Tokens ----------

type GrantResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
};

async function grant(
  params: Record<string, string>,
): Promise<Result<GrantResponse>> {
  try {
    const url = new URL(`${API}/grant/`);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
    const response = await fetch(url, { method: "GET", cache: "no-store" });
    const json = (await response
      .json()
      .catch(() => null)) as GrantResponse | null;
    if (!response.ok || !json?.access_token || !json.refresh_token) {
      return {
        success: false,
        error: json?.error_description
          ? `Moloni: ${json.error_description}`
          : "O Moloni recusou a autorização.",
      };
    }
    return { success: true, data: json };
  } catch {
    return { success: false, error: "Não foi possível contactar o Moloni." };
  }
}

async function storeTokens(admin: Admin, tokens: GrantResponse) {
  await Promise.all([
    admin.rpc("set_integration_secret", {
      p_name: MOLONI_ACCESS_TOKEN,
      p_value: tokens.access_token ?? "",
    }),
    admin.rpc("set_integration_secret", {
      p_name: MOLONI_REFRESH_TOKEN,
      p_value: tokens.refresh_token ?? "",
    }),
  ]);
  await admin
    .from("integration_settings")
    .update({
      moloni_token_expires_at: new Date(
        Date.now() + ((tokens.expires_in ?? 3600) - 120) * 1000,
      ).toISOString(),
    })
    .eq("id", true);
}

// Troca o código do callback OAuth pelos tokens e guarda-os.
export async function connectMoloniWithCode(input: {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  code: string;
}): Promise<Result<true>> {
  const admin = createAdminClient();
  if (!admin)
    return { success: false, error: "Sem acesso ao servidor de dados." };
  const tokens = await grant({
    grant_type: "authorization_code",
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    client_secret: input.clientSecret,
    code: input.code,
  });
  if (!tokens.success) return tokens;
  await storeTokens(admin, tokens.data);
  return { success: true, data: true };
}

let refreshing: Promise<Result<string>> | null = null;

async function accessToken(config: MoloniConfig): Promise<Result<string>> {
  if (config.test) return { success: true, data: config.test.accessToken };
  const admin = createAdminClient();
  if (!admin)
    return { success: false, error: "Sem acesso ao servidor de dados." };
  const { data: row } = await admin
    .from("integration_settings")
    .select("moloni_token_expires_at")
    .eq("id", true)
    .maybeSingle();
  const expiresAt = row?.moloni_token_expires_at
    ? new Date(row.moloni_token_expires_at).getTime()
    : 0;
  if (expiresAt > Date.now()) {
    const token = await readIntegrationSecret(MOLONI_ACCESS_TOKEN);
    if (token) return { success: true, data: token };
  }

  // Renovação: pedidos em paralelo partilham a mesma (cada renovação
  // invalida o refresh_token anterior).
  if (!refreshing) {
    refreshing = (async (): Promise<Result<string>> => {
      const refreshToken = await readIntegrationSecret(MOLONI_REFRESH_TOKEN);
      if (!refreshToken) {
        return {
          success: false,
          error:
            "A ligação ao Moloni expirou. Volta a ligar em Integrações → Faturação.",
        };
      }
      const tokens = await grant({
        grant_type: "refresh_token",
        client_id: config.clientId,
        client_secret: config.clientSecret,
        refresh_token: refreshToken,
      });
      if (!tokens.success) {
        return {
          success: false,
          error:
            "A ligação ao Moloni expirou (mais de 14 dias sem uso). Volta a ligar em Integrações → Faturação.",
        };
      }
      await storeTokens(admin, tokens.data);
      return { success: true, data: tokens.data.access_token as string };
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

// ---------- Pedidos ----------

function moloniError(body: unknown): string | null {
  if (Array.isArray(body)) {
    const parts = body
      .map((item) => {
        const e = item as { code?: string; description?: string };
        return e?.description || e?.code;
      })
      .filter(Boolean);
    return parts.length ? `Moloni: ${parts.join(" · ")}` : null;
  }
  const object = body as {
    error?: string;
    error_description?: string;
    valid?: number;
  } | null;
  if (object?.error) {
    return `Moloni: ${object.error_description || object.error}`;
  }
  if (object && object.valid === 0) return "O Moloni recusou o pedido.";
  return null;
}

export async function moloniCall<T = unknown>(
  config: MoloniConfig,
  endpoint: string,
  body: Record<string, unknown> = {},
): Promise<Result<T>> {
  const token = await accessToken(config);
  if (!token.success) return token;
  try {
    const url = new URL(`${config.test?.apiUrl ?? API}/${endpoint}/`);
    url.searchParams.set("access_token", token.data);
    url.searchParams.set("json", "true");
    url.searchParams.set("human_errors", "true");
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const json = (await response.json().catch(() => null)) as T | null;
    const error = moloniError(json);
    if (!response.ok || error) {
      return {
        success: false,
        error: error ?? `O Moloni devolveu um erro (${response.status}).`,
      };
    }
    return { success: true, data: json as T };
  } catch {
    return { success: false, error: "Sem ligação ao Moloni." };
  }
}

// ---------- Empresas e opções ----------

export async function listMoloniCompanies(
  config: MoloniConfig,
): Promise<Result<{ id: number; name: string; vat: string }[]>> {
  const result = await moloniCall<
    { company_id: number; name: string; vat: string }[]
  >(config, "companies/getAll");
  if (!result.success) return result;
  return {
    success: true,
    data: (result.data ?? []).map((c) => ({
      id: c.company_id,
      name: c.name,
      vat: c.vat,
    })),
  };
}

export async function loadMoloniOptions(
  config: MoloniConfig,
): Promise<Result<MoloniOptions>> {
  if (!config.companyId) {
    return { success: false, error: "Escolhe primeiro a empresa do Moloni." };
  }
  const company_id = config.companyId;
  const [sets, taxes, methods] = await Promise.all([
    moloniCall<{ document_set_id: number; name: string }[]>(
      config,
      "documentSets/getAll",
      { company_id },
    ),
    moloniCall<{ tax_id: number; name: string; value: number; type: number }[]>(
      config,
      "taxes/getAll",
      { company_id },
    ),
    moloniCall<{ payment_method_id: number; name: string }[]>(
      config,
      "paymentMethods/getAll",
      { company_id },
    ),
  ]);
  if (!sets.success) return sets;
  if (!taxes.success) return taxes;
  if (!methods.success) return methods;
  return {
    success: true,
    data: {
      documentSets: sets.data.map((s) => ({
        id: s.document_set_id,
        name: s.name,
      })),
      // Só taxas em percentagem (type 1), ex.: IVA 6%, 13%, 23%.
      taxes: taxes.data
        .filter((t) => t.type === 1 || t.type === undefined)
        .map((t) => ({ id: t.tax_id, name: t.name, value: Number(t.value) })),
      paymentMethods: methods.data.map((m) => ({
        id: m.payment_method_id,
        name: m.name,
      })),
    },
  };
}

// ---------- Cliente e artigo ----------

let countryCache: { iso: string; id: number; languageId: number }[] | null =
  null;

async function countryFor(
  config: MoloniConfig,
  iso: string,
): Promise<{ id: number; languageId: number }> {
  if (!countryCache) {
    const result = await moloniCall<
      {
        country_id: number;
        iso_3166_1: string;
        languages?: { language_id: number }[];
      }[]
    >(config, "countries/getAll");
    countryCache = result.success
      ? result.data.map((c) => ({
          iso: c.iso_3166_1?.toUpperCase(),
          id: c.country_id,
          languageId: c.languages?.[0]?.language_id ?? 1,
        }))
      : [];
  }
  const code = iso.toUpperCase().slice(0, 2);
  const found = countryCache.find((c) => c.iso === code);
  // Portugal é o id 1 no Moloni.
  return found ?? { id: 1, languageId: 1 };
}

async function firstId(
  config: MoloniConfig,
  endpoint: string,
  key: string,
): Promise<number> {
  const result = await moloniCall<Record<string, number>[]>(config, endpoint, {
    company_id: config.companyId,
  });
  return result.success && result.data[0] ? Number(result.data[0][key]) : 0;
}

async function ensureCustomer(
  config: MoloniConfig,
  input: InvoiceInput,
): Promise<Result<number>> {
  const company_id = config.companyId;
  const country = (input.customer.country || "PT").toUpperCase();
  const rawNif = input.customer.taxNumber?.replace(/\s/g, "") || "";
  const nif =
    rawNif && (!country.startsWith("PT") || isValidPortugueseNif(rawNif))
      ? rawNif
      : CONSUMIDOR_FINAL_NIF;
  const isConsumer = nif === CONSUMIDOR_FINAL_NIF;

  if (isConsumer && config.settings.consumer_customer_id) {
    return { success: true, data: config.settings.consumer_customer_id };
  }

  const existing = await moloniCall<{ customer_id: number }[]>(
    config,
    "customers/getByVat",
    { company_id, vat: nif },
  );
  if (existing.success && existing.data[0]) {
    return { success: true, data: existing.data[0].customer_id };
  }

  const [{ id: countryId, languageId }, number, maturityDateId] =
    await Promise.all([
      countryFor(config, country),
      moloniCall<{ number?: string } | string>(
        config,
        "customers/getNextNumber",
        {
          company_id,
        },
      ),
      firstId(config, "maturityDates/getAll", "maturity_date_id"),
    ]);
  const nextNumber =
    number.success && typeof number.data === "object"
      ? number.data.number
      : number.success
        ? String(number.data)
        : undefined;

  const created = await moloniCall<{ customer_id?: number }>(
    config,
    "customers/insert",
    {
      company_id,
      vat: nif,
      number: (nextNumber || `N${Date.now()}`).slice(0, 20),
      name: isConsumer ? "Consumidor final" : input.customer.name.slice(0, 100),
      language_id: languageId,
      address: input.customer.address || "Desconhecido",
      zip_code: input.customer.postcode || "",
      city: input.customer.city || "Desconhecido",
      country_id: countryId,
      maturity_date_id: maturityDateId,
      payment_method_id: config.settings.payment_method_id ?? 0,
      copies: [],
      notes: "Criado pela Noctiva",
    },
  );
  if (!created.success) return created;
  if (!created.data.customer_id) {
    return { success: false, error: "O Moloni não devolveu o cliente criado." };
  }
  return { success: true, data: created.data.customer_id };
}

// O artigo "Alojamento" (serviço) que vai em todas as faturas.
async function ensureProduct(config: MoloniConfig): Promise<Result<number>> {
  if (config.settings.product_id) {
    return { success: true, data: config.settings.product_id };
  }
  const company_id = config.companyId;
  const found = await moloniCall<{ product_id: number }[]>(
    config,
    "products/getByReference",
    { company_id, reference: PRODUCT_REFERENCE, exact: 1 },
  );
  if (found.success && found.data[0]) {
    return { success: true, data: found.data[0].product_id };
  }

  const categories = await moloniCall<{ category_id: number; name: string }[]>(
    config,
    "productCategories/getAll",
    { company_id, parent_id: 0 },
  );
  let categoryId = categories.success
    ? categories.data.find((c) => c.name.toLowerCase() === "alojamento")
        ?.category_id
    : undefined;
  if (!categoryId) {
    const category = await moloniCall<{ category_id?: number }>(
      config,
      "productCategories/insert",
      { company_id, parent_id: 0, name: "Alojamento" },
    );
    if (!category.success) return category;
    categoryId = category.data.category_id;
  }
  const unitId = await firstId(config, "measurementUnits/getAll", "unit_id");

  const product = await moloniCall<{ product_id?: number }>(
    config,
    "products/insert",
    {
      company_id,
      category_id: categoryId,
      type: 2,
      name: "Alojamento",
      reference: PRODUCT_REFERENCE,
      price: 0,
      unit_id: unitId,
      has_stock: 0,
      stock: 0,
      taxes: config.settings.tax_id
        ? [
            {
              tax_id: config.settings.tax_id,
              value: 0,
              order: 1,
              cumulative: 0,
            },
          ]
        : [],
    },
  );
  if (!product.success) return product;
  if (!product.data.product_id) {
    return { success: false, error: "O Moloni não devolveu o artigo criado." };
  }
  return { success: true, data: product.data.product_id };
}

// Guarda ids descobertos (artigo, consumidor final) para as próximas faturas.
async function rememberIds(
  config: MoloniConfig,
  patch: Partial<MoloniSettings>,
) {
  Object.assign(config.settings, patch);
  if (config.test) return;
  const admin = createAdminClient();
  if (!admin) return;
  const { data } = await admin
    .from("integration_settings")
    .select("moloni_settings")
    .eq("id", true)
    .maybeSingle();
  await admin
    .from("integration_settings")
    .update({
      moloni_settings: {
        ...normalizeMoloniSettings(data?.moloni_settings),
        ...patch,
      },
    })
    .eq("id", true);
}

// ---------- Documentos ----------

type MoloniDocument = {
  document_id: number;
  number: number;
  customer_id: number;
  document_type?: { saft_code?: string };
  products?: { product_id: number; document_product_id?: number }[];
};

async function getDocument(
  config: MoloniConfig,
  documentId: number,
): Promise<Result<MoloniDocument>> {
  return moloniCall<MoloniDocument>(config, "documents/getOne", {
    company_id: config.companyId,
    document_id: documentId,
  });
}

function documentLabel(
  config: MoloniConfig,
  doc: MoloniDocument,
  fallback: string,
) {
  const code = doc.document_type?.saft_code || fallback;
  const set = config.settings.document_set_name;
  return set ? `${code} ${set}/${doc.number}` : `${code} ${doc.number}`;
}

const netPrice = (total: number, vat: number) =>
  Math.round((total / (1 + vat / 100)) * 1_000_000) / 1_000_000;
const today = () => new Date().toISOString().slice(0, 10);

function checkReady(config: MoloniConfig): string | null {
  if (!config.companyId) return "Escolhe a empresa do Moloni em Integrações.";
  if (!config.settings.document_set_id)
    return "Escolhe a série do Moloni em Integrações.";
  if (!config.settings.tax_id)
    return "Escolhe a taxa de IVA do Moloni em Integrações.";
  if (
    config.settings.document_type === "FR" &&
    !config.settings.payment_method_id
  ) {
    return "Escolhe o método de pagamento do Moloni em Integrações.";
  }
  return null;
}

export async function createMoloniInvoice(
  config: MoloniConfig,
  input: InvoiceInput,
): Promise<
  Result<{ id: string; documentNo: string | null; documentType: string }>
> {
  const notReady = checkReady(config);
  if (notReady) return { success: false, error: notReady };
  const { settings } = config;

  const [customer, product] = await Promise.all([
    ensureCustomer(config, input),
    ensureProduct(config),
  ]);
  if (!customer.success) return customer;
  if (!product.success) return product;
  const isConsumer =
    !input.customer.taxNumber ||
    customer.data === settings.consumer_customer_id;
  await rememberIds(config, {
    product_id: product.data,
    ...(isConsumer && !settings.consumer_customer_id
      ? { consumer_customer_id: customer.data }
      : {}),
  });

  const total = Math.round(input.total * 100) / 100;
  const endpoint =
    settings.document_type === "FR"
      ? "invoiceReceipts/insert"
      : "invoices/insert";
  const created = await moloniCall<{ document_id?: number }>(config, endpoint, {
    company_id: config.companyId,
    date: today(),
    expiration_date: today(),
    document_set_id: settings.document_set_id,
    customer_id: customer.data,
    our_reference: input.bookingCode,
    products: [
      {
        product_id: product.data,
        name: describeInvoiceLine(settings.description, input).slice(0, 250),
        qty: 1,
        price: netPrice(total, settings.vat_percentage),
        discount: 0,
        taxes: [{ tax_id: settings.tax_id }],
      },
    ],
    ...(settings.document_type === "FR"
      ? {
          payments: [
            {
              payment_method_id: settings.payment_method_id,
              date: today(),
              value: total,
            },
          ],
        }
      : {}),
    notes: `Reserva ${input.bookingCode}`,
    status: 1,
  });
  if (!created.success) return created;
  if (!created.data.document_id) {
    return {
      success: false,
      error:
        "O Moloni aceitou o pedido mas não devolveu o documento. Confirma no Moloni antes de voltar a emitir.",
    };
  }
  const doc = await getDocument(config, created.data.document_id);
  return {
    success: true,
    data: {
      id: String(created.data.document_id),
      documentNo: doc.success
        ? documentLabel(config, doc.data, settings.document_type)
        : null,
      documentType: settings.document_type,
    },
  };
}

export async function createMoloniCreditNote(
  config: MoloniConfig,
  input: InvoiceInput,
  parentId: string,
): Promise<Result<{ id: string; documentNo: string | null }>> {
  const notReady = checkReady(config);
  if (notReady) return { success: false, error: notReady };
  const original = await getDocument(config, Number(parentId));
  if (!original.success) return original;
  const line = original.data.products?.[0];
  if (!line)
    return {
      success: false,
      error: "Não encontrei a linha da fatura original.",
    };

  const total = Math.round(input.total * 100) / 100;
  const created = await moloniCall<{ document_id?: number }>(
    config,
    "creditNotes/insert",
    {
      company_id: config.companyId,
      date: today(),
      document_set_id: config.settings.document_set_id,
      customer_id: original.data.customer_id,
      our_reference: input.bookingCode,
      associated_documents: [{ associated_id: Number(parentId), value: total }],
      products: [
        {
          product_id: line.product_id,
          related_id: line.document_product_id ?? line.product_id,
          name: describeInvoiceLine(config.settings.description, input).slice(
            0,
            250,
          ),
          qty: 1,
          price: netPrice(total, config.settings.vat_percentage),
          taxes: [{ tax_id: config.settings.tax_id }],
        },
      ],
      notes: `Anulação — reserva ${input.bookingCode} cancelada.`,
      status: 1,
    },
  );
  if (!created.success) return created;
  if (!created.data.document_id) {
    return {
      success: false,
      error: "O Moloni não devolveu a nota de crédito.",
    };
  }
  const doc = await getDocument(config, created.data.document_id);
  return {
    success: true,
    data: {
      id: String(created.data.document_id),
      documentNo: doc.success ? documentLabel(config, doc.data, "NC") : null,
    },
  };
}

export async function moloniDocumentPdfUrl(
  config: MoloniConfig,
  documentId: string,
): Promise<Result<string>> {
  const result = await moloniCall<{ url?: string }>(
    config,
    "documents/getPDFLink",
    {
      company_id: config.companyId,
      document_id: Number(documentId),
    },
  );
  if (!result.success) return result;
  return result.data.url
    ? { success: true, data: result.data.url }
    : { success: false, error: "O Moloni não devolveu o PDF." };
}
