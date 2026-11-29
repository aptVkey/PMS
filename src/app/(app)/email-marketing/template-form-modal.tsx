"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { Send, X } from "lucide-react";
import { saveTemplate, sendTestEmail, type FormState } from "./actions";
import type { EmailTemplate } from "@/lib/email-marketing";
import {
  SAMPLE_TEMPLATE_VARIABLES,
  TEMPLATE_VARIABLE_KEYS,
  TEMPLATE_VARIABLE_LABELS,
  renderTemplate,
} from "@/lib/email-marketing";
import { EMAIL_CONTENT_CLASSES, renderBrandedEmail } from "@/lib/email-layout";

const initialState: FormState = undefined;

const inputClasses =
  "min-h-11 w-full rounded-md border border-border bg-canvas px-3 text-body text-ink placeholder:text-ink-subdued focus:border-action focus:outline-none focus:ring-2 focus:ring-action focus:ring-offset-2";
const labelClasses = "text-body font-semibold text-ink";

export function TemplateFormModal({
  template,
  onClose,
}: {
  template?: EmailTemplate;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    saveTemplate,
    initialState,
  );

  useEffect(() => {
    if (state && "success" in state) onClose();
  }, [state, onClose]);

  // Inserir variáveis onde está o cursor (assunto ou corpo).
  const subjectRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const lastField = useRef<"subject" | "body">("body");
  function insertVariable(key: string) {
    const field =
      lastField.current === "subject" ? subjectRef.current : bodyRef.current;
    if (!field) return;
    const token = `{{${key}}}`;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    field.setRangeText(token, start, end, "end");
    field.focus();
  }

  // Pré-visualização com dados de exemplo (o textarea continua no DOM, oculto,
  // para o formulário enviar sempre o conteúdo atual).
  const [preview, setPreview] = useState<{
    subject: string;
    html: string;
  } | null>(null);
  function togglePreview() {
    if (preview) {
      setPreview(null);
      return;
    }
    setPreview({
      subject: renderTemplate(
        subjectRef.current?.value ?? "",
        SAMPLE_TEMPLATE_VARIABLES,
      ),
      html: renderTemplate(
        bodyRef.current?.value ?? "",
        SAMPLE_TEMPLATE_VARIABLES,
        {
          html: true,
        },
      ),
    });
  }

  // Email de teste (só para modelos já guardados).
  const [testTo, setTestTo] = useState("");
  const [testResult, setTestResult] = useState<
    { ok: true } | { ok: false; message: string } | null
  >(null);
  const [testing, startTest] = useTransition();
  function sendTest() {
    if (!template) return;
    setTestResult(null);
    startTest(async () => {
      const result = await sendTestEmail({
        templateId: template.id,
        to: testTo,
      });
      setTestResult(
        "error" in result ? { ok: false, message: result.error } : { ok: true },
      );
    });
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[94vh] w-full max-w-lg flex-col rounded-lg bg-canvas shadow-popover ui-form-modal lg:max-w-3xl">
        <div className="ui-form-header flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-[18px] font-bold text-ink">
            {template ? "Editar modelo" : "Novo modelo"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-md p-1 text-ink-subdued hover:bg-surface-1"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <form
          action={formAction}
          className="ui-form-scroll flex flex-col gap-4 overflow-y-auto px-6 py-5"
        >
          {template && <input type="hidden" name="id" value={template.id} />}

          <h3 className="ui-form-section-title">Detalhes do modelo</h3>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className={labelClasses}>
              Nome interno
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              defaultValue={template?.name}
              placeholder="Ex: Boas-vindas à reserva"
              className={inputClasses}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="subject" className={labelClasses}>
              Assunto
            </label>
            <input
              id="subject"
              name="subject"
              type="text"
              required
              ref={subjectRef}
              onFocus={() => (lastField.current = "subject")}
              defaultValue={template?.subject}
              placeholder="Ex: A tua reserva em {{property_name}} está confirmada"
              className={inputClasses}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="bodyHtml" className={labelClasses}>
                Corpo do email
              </label>
              <button
                type="button"
                onClick={togglePreview}
                className="rounded-pill border border-border px-3 py-1 text-[12px] font-semibold text-ink-muted hover:border-action hover:text-action"
              >
                {preview ? "Editar HTML" : "Pré-visualizar"}
              </button>
            </div>
            {preview && (
              <div className="overflow-hidden rounded-md border border-border">
                <p className="border-b border-border bg-surface-1 px-3 py-2 text-[12px] text-ink-muted">
                  <span className="text-ink-subdued">Assunto: </span>
                  {preview.subject}
                </p>
                <iframe
                  title="Pré-visualização do email"
                  sandbox=""
                  srcDoc={renderBrandedEmail({
                    contentHtml: preview.html,
                    preheader: preview.subject,
                  })}
                  className="h-[520px] w-full bg-white"
                />
                <p className="border-t border-border px-3 py-1.5 text-[11px] text-ink-subdued">
                  Com dados de exemplo (Ana, reserva #384…).
                </p>
              </div>
            )}
            <textarea
              id="bodyHtml"
              name="bodyHtml"
              rows={14}
              required
              ref={bodyRef}
              onFocus={() => (lastField.current = "body")}
              defaultValue={template?.body_html}
              placeholder="Olá {{guest_name}}, ..."
              className={`${inputClasses} min-h-0 py-2 font-mono text-[13px] ${preview ? "hidden" : ""}`}
            />
            <details className="rounded-md border border-border px-3 py-2 text-[12px] text-ink-subdued">
              <summary className="cursor-pointer font-semibold text-ink-muted">
                Como escrever o email (o design da marca é aplicado sozinho)
              </summary>
              <p className="mt-2">
                Escreve só o conteúdo: <code>&lt;h1&gt;</code> para o título,{" "}
                <code>&lt;p&gt;</code> para parágrafos, <code>&lt;b&gt;</code>{" "}
                para negrito e <code>&lt;hr&gt;</code> para separar a versão em
                inglês. O cabeçalho, as cores, as letras e o rodapé do website
                são acrescentados automaticamente. Elementos especiais:
              </p>
              <ul className="mt-2 flex flex-col gap-1">
                {EMAIL_CONTENT_CLASSES.map((c) => (
                  <li key={c.name}>
                    <span className="text-ink">{c.hint}:</span>{" "}
                    <code className="font-mono text-[11px]">{c.example}</code>
                  </li>
                ))}
              </ul>
            </details>
          </div>

          <div className="flex flex-col gap-2">
            <p className={labelClasses}>Variáveis</p>
            <p className="text-[12px] text-ink-subdued">
              Clica para inserir no assunto ou no corpo (onde está o cursor).
              São substituídas pelos dados de cada reserva no envio.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_VARIABLE_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insertVariable(key)}
                  title={`{{${key}}}`}
                  className="rounded-pill border border-border px-2.5 py-1 text-[12px] text-ink-muted transition-colors hover:border-action hover:text-action"
                >
                  {TEMPLATE_VARIABLE_LABELS[key]}
                </button>
              ))}
            </div>
          </div>

          {template && (
            <div className="flex flex-col gap-2 rounded-md border border-border p-3">
              <p className={labelClasses}>Enviar teste</p>
              <p className="text-[12px] text-ink-subdued">
                Envia a versão guardada deste modelo com dados de exemplo.
                Guarda primeiro se fizeste alterações.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  placeholder="o-teu-email@exemplo.pt"
                  aria-label="Email para o teste"
                  className={inputClasses}
                />
                <button
                  type="button"
                  onClick={sendTest}
                  disabled={testing || !testTo.includes("@")}
                  className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-border px-4 text-body font-semibold text-ink hover:border-action hover:text-action disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {testing ? "A enviar…" : "Enviar teste"}
                </button>
              </div>
              {testResult && (
                <p
                  aria-live="polite"
                  className={`text-[13px] ${testResult.ok ? "text-success" : "text-error"}`}
                >
                  {testResult.ok
                    ? "Email de teste enviado."
                    : testResult.message}
                </p>
              )}
            </div>
          )}

          {state && "error" in state && (
            <p aria-live="polite" className="text-body text-error">
              {state.error}
            </p>
          )}

          <div className="ui-form-footer flex justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-md border border-border bg-canvas px-4 text-body font-semibold text-ink transition-colors duration-fast ease-standard hover:bg-surface-1"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pending}
              className="min-h-11 rounded-md bg-action px-4 text-body font-semibold text-on-primary transition-colors duration-fast ease-standard hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? "A guardar..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
