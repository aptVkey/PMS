"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import Stripe from "stripe";
import Anthropic from "@anthropic-ai/sdk";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/permissions";
import {
  appUrl,
  maskSecret,
  STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET,
} from "@/lib/stripe";
import { ANTHROPIC_API_KEY, GEMINI_API_KEY, verifyGeminiKey } from "@/lib/ai";
import { AI_PROVIDERS, type AiProvider } from "@/lib/ai-providers";
import { RESEND_API_KEY } from "@/lib/resend";
import {
  WHATSAPP_ACCESS_TOKEN,
  verifyWhatsAppCredentials,
} from "@/lib/whatsapp";
import {
  PAYBYRD_API_KEY,
  PAYBYRD_WEBHOOK_PASSWORD,
  listPaybyrdWebhooks,
  registerPaybyrdWebhook,
  verifyPaybyrdApiKey,
} from "@/lib/paybyrd";
import { readIntegrationSecret } from "@/lib/integrations";
import {
  TOC_CLIENT_ID,
  TOC_CLIENT_SECRET,
  listTocSeries,
  loadTocConfig,
  verifyTocCredentials,
  type TocSeries,
} from "@/lib/toconline";
import {
  TOC_DEFAULT_REDIRECT_URL,
  TOC_DOCUMENT_TYPES,
  TOC_PAYMENT_MECHANISMS,
  normalizeTocSettings,
  type TocSettings,
} from "@/lib/toconline-config";
import {
  MOLONI_ACCESS_TOKEN,
  MOLONI_CLIENT_SECRET,
  MOLONI_REFRESH_TOKEN,
  listMoloniCompanies,
  loadMoloniConfig,
  loadMoloniOptions,
} from "@/lib/moloni";
import {
  MOLONI_DOCUMENT_TYPES,
  normalizeMoloniSettings,
  type MoloniOptions,
  type MoloniSettings,
} from "@/lib/moloni-config";
import {
  IX_API_KEY,
  loadIxConfig,
  loadIxOptions,
  verifyIxKey,
} from "@/lib/invoicexpress";
import {
  IX_DOCUMENT_TYPES,
  normalizeIxSettings,
  type IxOptions,
  type IxSettings,
} from "@/lib/invoicexpress-config";

const StripeSettingsSchema = z.object({
  // Vazio significa "manter a chave que já lá está" — assim o formulário pode
  // ser gravado só para mudar o URL, sem obrigar a recolar os segredos.
  secretKey: z.string().optional(),
  webhookSecret: z.string().optional(),
  appUrl: z
    .union([
      z.url({ error: "Indica um URL válido (com https://)." }),
      z.literal(""),
    ])
    .optional(),
});

export type IntegrationsFormState =
  { error: string } | { success: true; message: string } | undefined;

export async function saveStripeSettings(
  _prevState: IntegrationsFormState,
  formData: FormData,
): Promise<IntegrationsFormState> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const parsed = StripeSettingsSchema.safeParse({
    secretKey: (formData.get("secretKey") as string)?.trim() || undefined,
    webhookSecret:
      (formData.get("webhookSecret") as string)?.trim() || undefined,
    appUrl: (formData.get("appUrl") as string)?.trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Verifica os campos.",
    };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      error:
        "Falta a chave service_role do Supabase no servidor (SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  const update: Record<string, unknown> = {};

  if (parsed.data.secretKey) {
    if (!parsed.data.secretKey.startsWith("sk_")) {
      return {
        error:
          "A chave secreta da Stripe começa por sk_. Não uses aqui a chave publicável (pk_).",
      };
    }

    // Confirma a chave contra a Stripe antes de a guardar: mais vale falhar
    // aqui do que no primeiro hóspede a tentar pagar.
    let accountLabel: string;
    try {
      const account = await new Stripe(
        parsed.data.secretKey,
      ).accounts.retrieveCurrent();
      accountLabel =
        account.business_profile?.name ??
        account.settings?.dashboard?.display_name ??
        account.email ??
        account.id;
    } catch {
      return {
        error: "A Stripe recusou esta chave. Confirma que a copiaste inteira.",
      };
    }

    const { error } = await admin.rpc("set_integration_secret", {
      p_name: STRIPE_SECRET_KEY,
      p_value: parsed.data.secretKey,
    });

    if (error) {
      return { error: "Não foi possível guardar a chave. Tenta novamente." };
    }

    update.stripe_secret_hint = maskSecret(parsed.data.secretKey);
    update.stripe_account_label = accountLabel;
  }

  if (parsed.data.webhookSecret) {
    if (!parsed.data.webhookSecret.startsWith("whsec_")) {
      return { error: "O segredo do webhook começa por whsec_." };
    }

    const { error } = await admin.rpc("set_integration_secret", {
      p_name: STRIPE_WEBHOOK_SECRET,
      p_value: parsed.data.webhookSecret,
    });

    if (error) {
      return {
        error:
          "Não foi possível guardar o segredo do webhook. Tenta novamente.",
      };
    }

    update.stripe_webhook_set = true;
  }

  if (parsed.data.appUrl !== undefined) {
    update.app_url = parsed.data.appUrl || null;
  }

  if (Object.keys(update).length === 0) {
    return { error: "Não indicaste nada para guardar." };
  }

  const { error } = await admin
    .from("integration_settings")
    .update(update)
    .eq("id", true);

  if (error) {
    return {
      error: "Não foi possível guardar as definições. Tenta novamente.",
    };
  }

  revalidatePath("/integracoes");
  return { success: true, message: "Definições da Stripe guardadas." };
}

export async function disconnectStripe(): Promise<
  { error: string } | { success: true }
> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const admin = createAdminClient();
  if (!admin) {
    return { error: "Sem acesso ao servidor de dados." };
  }

  // Apagar o segredo do Vault é o que efetivamente desliga: sem chave, o
  // createStripeClient devolve null e a página pública volta ao modo pedido.
  await admin.rpc("set_integration_secret", {
    p_name: STRIPE_SECRET_KEY,
    p_value: "",
  });
  await admin.rpc("set_integration_secret", {
    p_name: STRIPE_WEBHOOK_SECRET,
    p_value: "",
  });

  const { error } = await admin
    .from("integration_settings")
    .update({
      stripe_secret_hint: null,
      stripe_webhook_set: false,
      stripe_account_label: null,
    })
    .eq("id", true);

  if (error) {
    return { error: "Não foi possível desligar a Stripe. Tenta novamente." };
  }

  revalidatePath("/integracoes");
  return { success: true };
}

const AnthropicSettingsSchema = z.object({
  apiKey: z.string().min(1, { error: "Indica a chave de API." }),
});

export async function saveAnthropicSettings(
  _prevState: IntegrationsFormState,
  formData: FormData,
): Promise<IntegrationsFormState> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const parsed = AnthropicSettingsSchema.safeParse({
    apiKey: (formData.get("apiKey") as string)?.trim(),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      error:
        "Falta a chave service_role do Supabase no servidor (SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  // Confirma a chave contra a Anthropic antes de a guardar: mais vale falhar
  // aqui do que na primeira fatura que alguém tentar ler.
  try {
    await new Anthropic({ apiKey: parsed.data.apiKey }).models.list({
      limit: 1,
    });
  } catch {
    return {
      error: "A Anthropic recusou esta chave. Confirma que a copiaste inteira.",
    };
  }

  const { error: secretError } = await admin.rpc("set_integration_secret", {
    p_name: ANTHROPIC_API_KEY,
    p_value: parsed.data.apiKey,
  });

  if (secretError) {
    return { error: "Não foi possível guardar a chave. Tenta novamente." };
  }

  const { error } = await admin
    .from("integration_settings")
    .update({ anthropic_key_hint: maskSecret(parsed.data.apiKey) })
    .eq("id", true);

  if (error) {
    return {
      error: "Não foi possível guardar as definições. Tenta novamente.",
    };
  }

  revalidatePath("/integracoes");
  return { success: true, message: "Chave da Anthropic guardada." };
}

export async function disconnectAnthropic(): Promise<
  { error: string } | { success: true }
> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const admin = createAdminClient();
  if (!admin) {
    return { error: "Sem acesso ao servidor de dados." };
  }

  await admin.rpc("set_integration_secret", {
    p_name: ANTHROPIC_API_KEY,
    p_value: "",
  });

  const { error } = await admin
    .from("integration_settings")
    .update({ anthropic_key_hint: null })
    .eq("id", true);

  // Se era o fornecedor escolhido, volta ao automático.
  await admin
    .from("integration_settings")
    .update({ ai_provider: null })
    .eq("id", true)
    .eq("ai_provider", "anthropic");

  if (error) {
    return { error: "Não foi possível desligar a IA. Tenta novamente." };
  }

  revalidatePath("/integracoes");
  return { success: true };
}

const GeminiSettingsSchema = z.object({
  apiKey: z.string().min(1, { error: "Indica a chave de API." }),
});

export async function saveGeminiSettings(
  _prevState: IntegrationsFormState,
  formData: FormData,
): Promise<IntegrationsFormState> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const parsed = GeminiSettingsSchema.safeParse({
    apiKey: (formData.get("apiKey") as string)?.trim(),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      error:
        "Falta a chave service_role do Supabase no servidor (SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  if (!(await verifyGeminiKey(parsed.data.apiKey))) {
    return {
      error: "A Google recusou esta chave. Confirma que a copiaste inteira.",
    };
  }

  const { error: secretError } = await admin.rpc("set_integration_secret", {
    p_name: GEMINI_API_KEY,
    p_value: parsed.data.apiKey,
  });

  if (secretError) {
    return { error: "Não foi possível guardar a chave. Tenta novamente." };
  }

  const { error } = await admin
    .from("integration_settings")
    .update({ gemini_key_hint: maskSecret(parsed.data.apiKey) })
    .eq("id", true);

  if (error) {
    return {
      error: "Não foi possível guardar as definições. Tenta novamente.",
    };
  }

  revalidatePath("/integracoes");
  return { success: true, message: "Chave da Gemini guardada." };
}

export async function disconnectGemini(): Promise<
  { error: string } | { success: true }
> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const admin = createAdminClient();
  if (!admin) {
    return { error: "Sem acesso ao servidor de dados." };
  }

  await admin.rpc("set_integration_secret", {
    p_name: GEMINI_API_KEY,
    p_value: "",
  });

  const { error } = await admin
    .from("integration_settings")
    .update({ gemini_key_hint: null })
    .eq("id", true);

  if (error) {
    return { error: "Não foi possível desligar a Gemini. Tenta novamente." };
  }

  await admin
    .from("integration_settings")
    .update({ ai_provider: null })
    .eq("id", true)
    .eq("ai_provider", "gemini");

  revalidatePath("/integracoes");
  return { success: true };
}

// Escolhe qual fornecedor lê as faturas quando há mais do que um ligado.
export async function setAiProvider(
  provider: AiProvider,
): Promise<{ error: string } | { success: true }> {
  const denied = await requireAdmin();
  if (denied) return denied;

  if (!AI_PROVIDERS.includes(provider)) {
    return { error: "Fornecedor inválido." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return { error: "Sem acesso ao servidor de dados." };
  }

  const { error } = await admin
    .from("integration_settings")
    .update({ ai_provider: provider })
    .eq("id", true);

  if (error) {
    return { error: "Não foi possível guardar a escolha. Tenta novamente." };
  }

  revalidatePath("/integracoes");
  return { success: true };
}

const ResendSettingsSchema = z.object({
  apiKey: z.string().optional(),
  fromEmail: z.email({ error: "Indica um email válido." }),
  fromName: z.string().optional(),
});

export async function saveResendSettings(
  _prevState: IntegrationsFormState,
  formData: FormData,
): Promise<IntegrationsFormState> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const parsed = ResendSettingsSchema.safeParse({
    apiKey: (formData.get("apiKey") as string)?.trim() || undefined,
    fromEmail: (formData.get("fromEmail") as string)?.trim(),
    fromName: (formData.get("fromName") as string)?.trim() || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      error:
        "Falta a chave service_role do Supabase no servidor (SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  const update: Record<string, unknown> = {
    resend_from_email: parsed.data.fromEmail,
    resend_from_name: parsed.data.fromName ?? null,
  };

  if (parsed.data.apiKey) {
    // Confirma a chave contra a Resend antes de a guardar: mais vale falhar
    // aqui do que na primeira campanha que alguém tentar enviar.
    const { error: resendError } = await new Resend(
      parsed.data.apiKey,
    ).apiKeys.list();

    if (resendError) {
      return {
        error: "A Resend recusou esta chave. Confirma que a copiaste inteira.",
      };
    }

    const { error: secretError } = await admin.rpc("set_integration_secret", {
      p_name: RESEND_API_KEY,
      p_value: parsed.data.apiKey,
    });

    if (secretError) {
      return { error: "Não foi possível guardar a chave. Tenta novamente." };
    }

    update.resend_key_hint = maskSecret(parsed.data.apiKey);
  }

  const { error } = await admin
    .from("integration_settings")
    .update(update)
    .eq("id", true);

  if (error) {
    return {
      error: "Não foi possível guardar as definições. Tenta novamente.",
    };
  }

  revalidatePath("/integracoes");
  return { success: true, message: "Definições da Resend guardadas." };
}

export async function disconnectResend(): Promise<
  { error: string } | { success: true }
> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const admin = createAdminClient();
  if (!admin) {
    return { error: "Sem acesso ao servidor de dados." };
  }

  await admin.rpc("set_integration_secret", {
    p_name: RESEND_API_KEY,
    p_value: "",
  });

  const { error } = await admin
    .from("integration_settings")
    .update({ resend_key_hint: null })
    .eq("id", true);

  if (error) {
    return { error: "Não foi possível desligar a Resend. Tenta novamente." };
  }

  revalidatePath("/integracoes");
  return { success: true };
}

const WhatsAppSettingsSchema = z.object({
  // Vazio significa "manter o token que já lá está".
  accessToken: z.string().optional(),
  phoneNumberId: z.string().min(1, { error: "Indica o Phone Number ID." }),
  businessAccountId: z.string().optional(),
});

export async function saveWhatsAppSettings(
  _prevState: IntegrationsFormState,
  formData: FormData,
): Promise<IntegrationsFormState> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const parsed = WhatsAppSettingsSchema.safeParse({
    accessToken: (formData.get("accessToken") as string)?.trim() || undefined,
    phoneNumberId: (formData.get("phoneNumberId") as string)?.trim(),
    businessAccountId:
      (formData.get("businessAccountId") as string)?.trim() || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      error:
        "Falta a chave service_role do Supabase no servidor (SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  // Se não vier token novo, valida com o que já está guardado — precisamos
  // sempre de confirmar a combinação (token, phone number id) contra a Meta,
  // mesmo que só o Phone Number ID tenha mudado.
  const tokenToVerify =
    parsed.data.accessToken ??
    (await readIntegrationSecret(WHATSAPP_ACCESS_TOKEN));

  if (!tokenToVerify) {
    return { error: "Indica o token de acesso." };
  }

  const verification = await verifyWhatsAppCredentials(
    tokenToVerify,
    parsed.data.phoneNumberId,
  );

  if (!verification.success) {
    return { error: verification.error };
  }

  if (parsed.data.accessToken) {
    const { error: secretError } = await admin.rpc("set_integration_secret", {
      p_name: WHATSAPP_ACCESS_TOKEN,
      p_value: parsed.data.accessToken,
    });

    if (secretError) {
      return { error: "Não foi possível guardar o token. Tenta novamente." };
    }
  }

  const { error } = await admin
    .from("integration_settings")
    .update({
      whatsapp_token_hint: maskSecret(tokenToVerify),
      whatsapp_phone_number_id: parsed.data.phoneNumberId,
      whatsapp_business_account_id: parsed.data.businessAccountId ?? null,
      whatsapp_verified_name: verification.verifiedName || null,
    })
    .eq("id", true);

  if (error) {
    return {
      error: "Não foi possível guardar as definições. Tenta novamente.",
    };
  }

  revalidatePath("/integracoes");
  return {
    success: true,
    message: `WhatsApp ligado (${verification.displayPhoneNumber || verification.verifiedName || "sem nome"}).`,
  };
}

export async function disconnectWhatsApp(): Promise<
  { error: string } | { success: true }
> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const admin = createAdminClient();
  if (!admin) {
    return { error: "Sem acesso ao servidor de dados." };
  }

  await admin.rpc("set_integration_secret", {
    p_name: WHATSAPP_ACCESS_TOKEN,
    p_value: "",
  });

  const { error } = await admin
    .from("integration_settings")
    .update({
      whatsapp_token_hint: null,
      whatsapp_phone_number_id: null,
      whatsapp_business_account_id: null,
      whatsapp_verified_name: null,
    })
    .eq("id", true);

  if (error) {
    return { error: "Não foi possível desligar o WhatsApp. Tenta novamente." };
  }

  revalidatePath("/integracoes");
  return { success: true };
}

const PaybyrdSettingsSchema = z.object({
  apiKey: z.string().min(1, { error: "Indica a chave de API." }),
});

export async function savePaybyrdSettings(
  _prevState: IntegrationsFormState,
  formData: FormData,
): Promise<IntegrationsFormState> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const parsed = PaybyrdSettingsSchema.safeParse({
    apiKey: (formData.get("apiKey") as string)?.trim(),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      error:
        "Falta a chave service_role do Supabase no servidor (SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  // Confirma a chave contra a Paybyrd antes de a guardar: mais vale falhar
  // aqui do que na primeira reserva que alguém tentar pagar.
  const verification = await verifyPaybyrdApiKey(parsed.data.apiKey);
  if (!verification.success) {
    return { error: verification.error };
  }

  const { error: secretError } = await admin.rpc("set_integration_secret", {
    p_name: PAYBYRD_API_KEY,
    p_value: parsed.data.apiKey,
  });

  if (secretError) {
    return { error: "Não foi possível guardar a chave. Tenta novamente." };
  }

  // A chave sozinha não chega para receber notificações de pagamento — é
  // preciso também registar o endpoint de webhook desta app na Paybyrd, que
  // gera credenciais próprias (webhookUser/webhookPassword) para o
  // autenticar. Reaproveita o registo se já existir um para este URL, em
  // vez de duplicar a cada vez que a chave é guardada.
  const base = await appUrl();
  const webhookUrl = `${base}/api/paybyrd/webhook`;
  const existingWebhooks = await listPaybyrdWebhooks(parsed.data.apiKey);
  const existing = existingWebhooks.find((w) => w.url === webhookUrl);

  const webhookUpdate: Record<string, unknown> = {
    paybyrd_key_hint: maskSecret(parsed.data.apiKey),
  };

  if (existing) {
    webhookUpdate.paybyrd_webhook_id = existing.id;
    webhookUpdate.paybyrd_webhook_user = existing.webhookUser;
    await admin.rpc("set_integration_secret", {
      p_name: PAYBYRD_WEBHOOK_PASSWORD,
      p_value: existing.webhookPassword,
    });
  } else {
    const registration = await registerPaybyrdWebhook(
      parsed.data.apiKey,
      webhookUrl,
    );
    if (registration.success) {
      webhookUpdate.paybyrd_webhook_id = registration.webhook.id;
      webhookUpdate.paybyrd_webhook_user = registration.webhook.webhookUser;
      await admin.rpc("set_integration_secret", {
        p_name: PAYBYRD_WEBHOOK_PASSWORD,
        p_value: registration.webhook.webhookPassword,
      });
    }
    // Se o registo do webhook falhar, a chave fica na mesma guardada — só
    // não há notificações automáticas até se tentar guardar de novo.
  }

  const { error } = await admin
    .from("integration_settings")
    .update(webhookUpdate)
    .eq("id", true);

  if (error) {
    return {
      error: "Não foi possível guardar as definições. Tenta novamente.",
    };
  }

  revalidatePath("/integracoes");
  return { success: true, message: "Chave da Paybyrd guardada." };
}

export async function disconnectPaybyrd(): Promise<
  { error: string } | { success: true }
> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const admin = createAdminClient();
  if (!admin) {
    return { error: "Sem acesso ao servidor de dados." };
  }

  await admin.rpc("set_integration_secret", {
    p_name: PAYBYRD_API_KEY,
    p_value: "",
  });
  await admin.rpc("set_integration_secret", {
    p_name: PAYBYRD_WEBHOOK_PASSWORD,
    p_value: "",
  });

  const { error } = await admin
    .from("integration_settings")
    .update({
      paybyrd_key_hint: null,
      paybyrd_webhook_id: null,
      paybyrd_webhook_user: null,
    })
    .eq("id", true);

  if (error) {
    return { error: "Não foi possível desligar a Paybyrd. Tenta novamente." };
  }

  revalidatePath("/integracoes");
  return { success: true };
}

// ---------- TOC Online (faturação) ----------

const TocCredentialsSchema = z.object({
  // Vazios = manter os que já estão guardados (para só mudar endereços).
  clientId: z.string().optional(),
  clientSecret: z.string().optional(),
  oauthUrl: z.url({ error: "Indica o endereço OAuth (https://...)." }),
  apiUrl: z.url({ error: "Indica o endereço da API (https://...)." }),
  redirectUrl: z
    .union([z.url({ error: "Endereço de retorno inválido." }), z.literal("")])
    .optional(),
});

export async function saveTocOnlineCredentials(
  _prevState: IntegrationsFormState,
  formData: FormData,
): Promise<IntegrationsFormState> {
  const denied = await requireAdmin();
  if (denied) return denied;

  const parsed = TocCredentialsSchema.safeParse({
    clientId: (formData.get("clientId") as string)?.trim() || undefined,
    clientSecret: (formData.get("clientSecret") as string)?.trim() || undefined,
    oauthUrl: (formData.get("oauthUrl") as string)?.trim(),
    apiUrl: (formData.get("apiUrl") as string)?.trim(),
    redirectUrl: (formData.get("redirectUrl") as string)?.trim() || "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      error:
        "Falta a chave service_role do Supabase no servidor (SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  const clientId =
    parsed.data.clientId ?? (await readIntegrationSecret(TOC_CLIENT_ID));
  const clientSecret =
    parsed.data.clientSecret ??
    (await readIntegrationSecret(TOC_CLIENT_SECRET));
  if (!clientId || !clientSecret) {
    return { error: "Indica o Client ID e o Client Secret da TOC Online." };
  }

  // Confirma tudo contra a TOC Online antes de guardar.
  const verification = await verifyTocCredentials({
    clientId,
    clientSecret,
    oauthUrl: parsed.data.oauthUrl,
    apiUrl: parsed.data.apiUrl,
    redirectUrl: parsed.data.redirectUrl || TOC_DEFAULT_REDIRECT_URL,
  });
  if (!verification.success) return { error: verification.error };

  const [{ error: idError }, { error: secretError }] = await Promise.all([
    admin.rpc("set_integration_secret", {
      p_name: TOC_CLIENT_ID,
      p_value: clientId,
    }),
    admin.rpc("set_integration_secret", {
      p_name: TOC_CLIENT_SECRET,
      p_value: clientSecret,
    }),
  ]);
  if (idError || secretError) {
    return { error: "Não foi possível guardar as chaves. Tenta novamente." };
  }

  const { data: current } = await admin
    .from("integration_settings")
    .select("toconline_settings")
    .eq("id", true)
    .maybeSingle();
  const settings = normalizeTocSettings(current?.toconline_settings);
  // Se ainda não há série escolhida, usa a primeira do tipo de documento.
  if (!settings.series_id) {
    const first = verification.data.series.find(
      (s) => s.documentType === settings.document_type,
    );
    if (first) {
      settings.series_id = first.id;
      settings.series_prefix = first.prefix;
    }
  }

  const { error } = await admin
    .from("integration_settings")
    .update({
      toconline_client_hint: maskSecret(clientId),
      toconline_oauth_url: parsed.data.oauthUrl,
      toconline_api_url: parsed.data.apiUrl,
      toconline_redirect_url: parsed.data.redirectUrl || null,
      toconline_settings: settings,
    })
    .eq("id", true);
  // Primeiro software ligado passa a ser o ativo.
  await admin
    .from("integration_settings")
    .update({ invoicing_provider: "toconline" })
    .eq("id", true)
    .is("invoicing_provider", null);
  if (error) {
    return {
      error: "Não foi possível guardar as definições. Tenta novamente.",
    };
  }

  revalidatePath("/integracoes");
  return {
    success: true,
    message: `Ligação à TOC Online confirmada — ${verification.data.series.length} série(s) encontrada(s).`,
  };
}

const TocSettingsSchema = z.object({
  document_type: z.enum(TOC_DOCUMENT_TYPES),
  series_id: z.string().max(40).nullable(),
  series_prefix: z.string().max(40).nullable(),
  vat_percentage: z.union([z.literal(6), z.literal(13), z.literal(23)]),
  item_code: z.string().trim().max(60),
  payment_mechanism: z.enum(TOC_PAYMENT_MECHANISMS),
  description: z.string().trim().min(3).max(200),
  auto_issue: z.boolean(),
  auto_email: z.boolean(),
  auto_credit_note: z.boolean(),
});

export async function saveTocOnlineSettings(
  input: z.input<typeof TocSettingsSchema>,
): Promise<{ error: string } | { success: true }> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = TocSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }

  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };
  const { data: current } = await admin
    .from("integration_settings")
    .select("toconline_settings")
    .eq("id", true)
    .maybeSingle();
  const previous = normalizeTocSettings(current?.toconline_settings);

  const next: TocSettings = {
    ...previous,
    ...parsed.data,
    // Ao ligar a emissão automática, só conta daqui para a frente.
    auto_issue_since: parsed.data.auto_issue
      ? (previous.auto_issue && previous.auto_issue_since) ||
        new Date().toISOString()
      : null,
  };

  const { error } = await admin
    .from("integration_settings")
    .update({ toconline_settings: next })
    .eq("id", true);
  if (error) return { error: "Não foi possível guardar. Tenta novamente." };

  revalidatePath("/integracoes");
  revalidatePath("/automacao");
  return { success: true };
}

export async function loadTocOnlineSeries(
  documentType: string,
): Promise<{ error: string } | { success: true; series: TocSeries[] }> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const config = await loadTocConfig();
  if (!config) return { error: "A TOC Online não está configurada." };
  const result = await listTocSeries(config, documentType);
  return result.success
    ? { success: true, series: result.data }
    : { error: result.error };
}

export async function disconnectTocOnline(): Promise<
  { error: string } | { success: true }
> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };

  await Promise.all([
    admin.rpc("set_integration_secret", { p_name: TOC_CLIENT_ID, p_value: "" }),
    admin.rpc("set_integration_secret", {
      p_name: TOC_CLIENT_SECRET,
      p_value: "",
    }),
  ]);
  const { data: current } = await admin
    .from("integration_settings")
    .select("toconline_settings")
    .eq("id", true)
    .maybeSingle();
  const settings = normalizeTocSettings(current?.toconline_settings);
  const { error } = await admin
    .from("integration_settings")
    .update({
      toconline_client_hint: null,
      // A emissão automática desliga-se com a integração.
      toconline_settings: {
        ...settings,
        auto_issue: false,
        auto_issue_since: null,
      },
    })
    .eq("id", true);
  // Se era o software ativo, passa para o Moloni (se ligado) ou nenhum.
  const { data: active } = await admin
    .from("integration_settings")
    .select("invoicing_provider, moloni_company_id, invoicexpress_key_hint")
    .eq("id", true)
    .maybeSingle();
  if (active?.invoicing_provider === "toconline") {
    await admin
      .from("integration_settings")
      .update({
        invoicing_provider: active.moloni_company_id
          ? "moloni"
          : active.invoicexpress_key_hint
            ? "invoicexpress"
            : null,
      })
      .eq("id", true);
  }
  if (error) {
    return {
      error: "Não foi possível desligar a TOC Online. Tenta novamente.",
    };
  }
  revalidatePath("/integracoes");
  return { success: true };
}

// ---------- Moloni (faturação) ----------

const MoloniAppSchema = z.object({
  clientId: z
    .string()
    .trim()
    .min(2, { error: "Indica o Developer ID." })
    .max(120),
  // Vazio = manter o segredo guardado.
  clientSecret: z.string().trim().max(200).optional(),
});

// Guarda o Developer ID e o Client Secret. A ligação à conta faz-se a seguir,
// no site do Moloni (botão «Ligar ao Moloni»).
export async function saveMoloniApp(
  _prevState: IntegrationsFormState,
  formData: FormData,
): Promise<IntegrationsFormState> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = MoloniAppSchema.safeParse({
    clientId: formData.get("clientId"),
    clientSecret: (formData.get("clientSecret") as string)?.trim() || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }
  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };

  const existingSecret = await readIntegrationSecret(MOLONI_CLIENT_SECRET);
  if (!parsed.data.clientSecret && !existingSecret) {
    return { error: "Indica o Client Secret do Moloni." };
  }
  if (parsed.data.clientSecret) {
    const { error } = await admin.rpc("set_integration_secret", {
      p_name: MOLONI_CLIENT_SECRET,
      p_value: parsed.data.clientSecret,
    });
    if (error) return { error: "Não foi possível guardar o segredo." };
  }
  const { error } = await admin
    .from("integration_settings")
    .update({ moloni_client_id: parsed.data.clientId })
    .eq("id", true);
  if (error) return { error: "Não foi possível guardar. Tenta novamente." };

  revalidatePath("/integracoes");
  return {
    success: true,
    message:
      "Dados da aplicação guardados. Agora carrega em «Ligar ao Moloni».",
  };
}

export async function listMoloniCompaniesAction(): Promise<
  | { error: string }
  | { success: true; companies: { id: number; name: string; vat: string }[] }
> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const config = await loadMoloniConfig();
  if (!config) return { error: "O Moloni não está ligado." };
  const result = await listMoloniCompanies(config);
  return result.success
    ? { success: true, companies: result.data }
    : { error: result.error };
}

export async function selectMoloniCompany(company: {
  id: number;
  name: string;
}): Promise<{ error: string } | { success: true }> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const config = await loadMoloniConfig();
  if (!config) return { error: "O Moloni não está ligado." };
  // Só se aceita uma empresa a que esta ligação tenha mesmo acesso.
  const companies = await listMoloniCompanies(config);
  if (!companies.success) return { error: companies.error };
  const match = companies.data.find((c) => c.id === Number(company.id));
  if (!match) return { error: "Empresa inválida." };

  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };
  const { data: row } = await admin
    .from("integration_settings")
    .select("invoicing_provider")
    .eq("id", true)
    .maybeSingle();
  // Ao mudar de empresa, os ids (série, IVA, artigo, cliente) deixam de valer.
  const { error } = await admin
    .from("integration_settings")
    .update({
      moloni_company_id: match.id,
      moloni_company_name: match.name,
      moloni_settings: {
        ...config.settings,
        ...(config.companyId !== match.id
          ? {
              document_set_id: null,
              document_set_name: null,
              tax_id: null,
              payment_method_id: null,
              product_id: null,
              consumer_customer_id: null,
            }
          : {}),
      },
      ...(row?.invoicing_provider ? {} : { invoicing_provider: "moloni" }),
    })
    .eq("id", true);
  if (error) return { error: "Não foi possível guardar a empresa." };
  revalidatePath("/integracoes");
  return { success: true };
}

export async function loadMoloniOptionsAction(): Promise<
  { error: string } | { success: true; options: MoloniOptions }
> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const config = await loadMoloniConfig();
  if (!config) return { error: "O Moloni não está ligado." };
  const result = await loadMoloniOptions(config);
  return result.success
    ? { success: true, options: result.data }
    : { error: result.error };
}

const MoloniSettingsSchema = z.object({
  document_type: z.enum(MOLONI_DOCUMENT_TYPES),
  document_set_id: z.number().int().positive().nullable(),
  document_set_name: z.string().max(80).nullable(),
  tax_id: z.number().int().positive().nullable(),
  vat_percentage: z.number().min(0).max(100),
  payment_method_id: z.number().int().positive().nullable(),
  description: z.string().trim().min(3).max(200),
  auto_issue: z.boolean(),
  auto_email: z.boolean(),
  auto_credit_note: z.boolean(),
});

export async function saveMoloniSettings(
  input: z.input<typeof MoloniSettingsSchema>,
): Promise<{ error: string } | { success: true }> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = MoloniSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }
  const config = await loadMoloniConfig();
  if (!config) return { error: "O Moloni não está ligado." };
  const previous = config.settings;
  const next: MoloniSettings = {
    ...previous,
    ...parsed.data,
    // Se a taxa de IVA mudar, o artigo «Alojamento» é revisto na próxima fatura.
    product_id:
      previous.tax_id === parsed.data.tax_id ? previous.product_id : null,
    auto_issue_since: parsed.data.auto_issue
      ? (previous.auto_issue && previous.auto_issue_since) ||
        new Date().toISOString()
      : null,
  };
  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };
  const { error } = await admin
    .from("integration_settings")
    .update({ moloni_settings: next })
    .eq("id", true);
  if (error) return { error: "Não foi possível guardar. Tenta novamente." };
  revalidatePath("/integracoes");
  revalidatePath("/automacao");
  return { success: true };
}

export async function disconnectMoloni(): Promise<
  { error: string } | { success: true }
> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };
  await Promise.all(
    [MOLONI_ACCESS_TOKEN, MOLONI_REFRESH_TOKEN].map((name) =>
      admin.rpc("set_integration_secret", { p_name: name, p_value: "" }),
    ),
  );
  const { data: row } = await admin
    .from("integration_settings")
    .select(
      "invoicing_provider, toconline_client_hint, invoicexpress_key_hint, moloni_settings",
    )
    .eq("id", true)
    .maybeSingle();
  const { error } = await admin
    .from("integration_settings")
    .update({
      moloni_company_id: null,
      moloni_company_name: null,
      moloni_connected_at: null,
      moloni_token_expires_at: null,
      moloni_settings: {
        ...normalizeMoloniSettings(row?.moloni_settings),
        auto_issue: false,
        auto_issue_since: null,
      },
      ...(row?.invoicing_provider === "moloni"
        ? {
            invoicing_provider: row.toconline_client_hint
              ? "toconline"
              : row.invoicexpress_key_hint
                ? "invoicexpress"
                : null,
          }
        : {}),
    })
    .eq("id", true);
  if (error) return { error: "Não foi possível desligar o Moloni." };
  revalidatePath("/integracoes");
  return { success: true };
}

// Software de faturação usado nas novas faturas.
export async function setInvoicingProvider(
  provider: string,
): Promise<{ error: string } | { success: true }> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = z
    .enum(["toconline", "moloni", "invoicexpress"])
    .safeParse(provider);
  if (!parsed.success) return { error: "Software inválido." };
  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };
  const { data: row } = await admin
    .from("integration_settings")
    .select("toconline_client_hint, moloni_company_id, invoicexpress_key_hint")
    .eq("id", true)
    .maybeSingle();
  const ready =
    parsed.data === "toconline"
      ? Boolean(row?.toconline_client_hint)
      : parsed.data === "moloni"
        ? Boolean(row?.moloni_company_id)
        : Boolean(row?.invoicexpress_key_hint);
  if (!ready) return { error: "Liga primeiro esse software." };
  const { error } = await admin
    .from("integration_settings")
    .update({ invoicing_provider: parsed.data })
    .eq("id", true);
  if (error) return { error: "Não foi possível guardar." };
  revalidatePath("/integracoes");
  revalidatePath("/automacao");
  return { success: true };
}

// ---------- InvoiceXpress (faturação) ----------

// Guarda e valida a chave de API (lê as séries e as taxas da conta).
export async function saveInvoiceXpressKey(
  _prevState: IntegrationsFormState,
  formData: FormData,
): Promise<IntegrationsFormState> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = z
    .string()
    .trim()
    .min(10, { error: "Indica a chave de API da InvoiceXpress." })
    .max(200)
    .safeParse(formData.get("apiKey"));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Chave inválida." };
  }
  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };

  const verification = await verifyIxKey(parsed.data);
  if (!verification.success) return { error: verification.error };

  const { error: secretError } = await admin.rpc("set_integration_secret", {
    p_name: IX_API_KEY,
    p_value: parsed.data,
  });
  if (secretError) return { error: "Não foi possível guardar a chave." };

  const { data: row } = await admin
    .from("integration_settings")
    .select("invoicexpress_settings, invoicing_provider")
    .eq("id", true)
    .maybeSingle();
  const settings = normalizeIxSettings(row?.invoicexpress_settings);
  // Pré-escolhe a série por omissão e a taxa de 6% (alojamento), se existirem.
  if (!settings.sequence_id) {
    const sequence =
      verification.data.sequences.find((s) => s.isDefault) ??
      verification.data.sequences[0];
    if (sequence) {
      settings.sequence_id = sequence.id;
      settings.sequence_name = sequence.name;
    }
  }
  if (!settings.tax_name) {
    const tax = verification.data.taxes.find((t) => t.value === 6);
    if (tax) {
      settings.tax_name = tax.name;
      settings.vat_percentage = tax.value;
    }
  }
  const { error } = await admin
    .from("integration_settings")
    .update({
      invoicexpress_key_hint: maskSecret(parsed.data),
      invoicexpress_settings: settings,
      ...(row?.invoicing_provider
        ? {}
        : { invoicing_provider: "invoicexpress" }),
    })
    .eq("id", true);
  if (error) return { error: "Não foi possível guardar. Tenta novamente." };

  revalidatePath("/integracoes");
  return {
    success: true,
    message: `Ligação à InvoiceXpress confirmada — ${verification.data.sequences.length} série(s) e ${verification.data.taxes.length} taxa(s).`,
  };
}

export async function loadInvoiceXpressOptions(): Promise<
  { error: string } | { success: true; options: IxOptions }
> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const config = await loadIxConfig();
  if (!config) return { error: "A InvoiceXpress não está ligada." };
  const result = await loadIxOptions(config);
  return result.success
    ? { success: true, options: result.data }
    : { error: result.error };
}

const IxSettingsSchema = z.object({
  document_type: z.enum(IX_DOCUMENT_TYPES),
  sequence_id: z.number().int().positive().nullable(),
  sequence_name: z.string().max(80).nullable(),
  tax_name: z.string().trim().min(1).max(80).nullable(),
  vat_percentage: z.number().min(0).max(100),
  description: z.string().trim().min(3).max(200),
  auto_issue: z.boolean(),
  auto_email: z.boolean(),
  auto_credit_note: z.boolean(),
});

export async function saveInvoiceXpressSettings(
  input: z.input<typeof IxSettingsSchema>,
): Promise<{ error: string } | { success: true }> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const parsed = IxSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifica os campos." };
  }
  const config = await loadIxConfig();
  if (!config) return { error: "A InvoiceXpress não está ligada." };
  const previous = config.settings;
  const next: IxSettings = {
    ...previous,
    ...parsed.data,
    auto_issue_since: parsed.data.auto_issue
      ? (previous.auto_issue && previous.auto_issue_since) ||
        new Date().toISOString()
      : null,
  };
  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };
  const { error } = await admin
    .from("integration_settings")
    .update({ invoicexpress_settings: next })
    .eq("id", true);
  if (error) return { error: "Não foi possível guardar. Tenta novamente." };
  revalidatePath("/integracoes");
  revalidatePath("/automacao");
  return { success: true };
}

export async function disconnectInvoiceXpress(): Promise<
  { error: string } | { success: true }
> {
  const denied = await requireAdmin();
  if (denied) return denied;
  const admin = createAdminClient();
  if (!admin) return { error: "Sem acesso ao servidor de dados." };
  await admin.rpc("set_integration_secret", {
    p_name: IX_API_KEY,
    p_value: "",
  });
  const { data: row } = await admin
    .from("integration_settings")
    .select(
      "invoicing_provider, toconline_client_hint, moloni_company_id, invoicexpress_settings",
    )
    .eq("id", true)
    .maybeSingle();
  const { error } = await admin
    .from("integration_settings")
    .update({
      invoicexpress_key_hint: null,
      invoicexpress_settings: {
        ...normalizeIxSettings(row?.invoicexpress_settings),
        auto_issue: false,
        auto_issue_since: null,
      },
      ...(row?.invoicing_provider === "invoicexpress"
        ? {
            invoicing_provider: row.toconline_client_hint
              ? "toconline"
              : row.moloni_company_id
                ? "moloni"
                : null,
          }
        : {}),
    })
    .eq("id", true);
  if (error) return { error: "Não foi possível desligar a InvoiceXpress." };
  revalidatePath("/integracoes");
  return { success: true };
}
