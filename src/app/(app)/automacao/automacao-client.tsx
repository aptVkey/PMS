"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarSync,
  CheckCircle2,
  Mail,
  Play,
  Receipt,
  RefreshCw,
  Sparkles,
  Users,
  Wallet,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import {
  AUTOMATION_LABELS,
  relativeTime,
  type AutomationKind,
  type AutomationOverview,
  type AutomationRun,
} from "@/lib/automation";
import { formatNumber } from "@/lib/format";
import { runBookingStatusNow, setBookingStatusAutomation } from "./actions";

type Tone = "on" | "off" | "warn" | "error" | "always";

const TONE_STYLES: Record<Tone, string> = {
  on: "bg-success/12 text-success",
  always: "bg-aurora/12 text-aurora",
  off: "bg-surface-2 text-ink-subdued",
  warn: "bg-highlight/15 text-highlight-ink",
  error: "bg-error/12 text-error",
};

const KIND_ICONS: Record<AutomationKind, LucideIcon> = {
  booking_status: CalendarSync,
  ical_sync: RefreshCw,
  email_flows: Mail,
  invoicing: Receipt,
};

type Alert = { text: string; href?: string; action?: string };

// Fora do render: depende da hora atual.
function buildView(o: AutomationOverview) {
  const now = Date.now();
  const cronOn = (name: string) => o.cron[name] !== false;

  const alerts: Alert[] = [];
  if (!o.app_url_ok) {
    alerts.push({
      text: "Falta o URL público da aplicação: a sincronização de canais e os emails automáticos não correm.",
      href: "/integracoes",
      action: "Abrir Integrações",
    });
  }
  if (o.ical.errors > 0) {
    alerts.push({
      text: `${o.ical.errors} canal(is) iCal com erro na última sincronização.`,
      href: "/alojamentos",
      action: "Ver canais",
    });
  }
  if (o.pending_past > 0) {
    alerts.push({
      text: `${o.pending_past} pedido(s) de reserva continuam «Pendente» com a data de chegada já passada.`,
      href: "/reservas",
      action: "Rever reservas",
    });
  }
  if (o.confirmed_past > 0 && !o.settings.booking_status_enabled) {
    alerts.push({
      text: `${o.confirmed_past} reserva(s) já terminaram mas continuam «Confirmada» ou «Em curso». Liga os estados automáticos para as concluir.`,
    });
  }
  if (o.email.active_flows > 0 && !o.resend_ok) {
    alerts.push({
      text: "Há fluxos de email ativos mas o envio (Resend) não está configurado.",
      href: "/integracoes",
      action: "Configurar envio",
    });
  }
  if (o.invoicing && o.invoicing.errors_7d > 0) {
    alerts.push({
      text: `${o.invoicing.errors_7d} tentativa(s) de faturação na TOC Online falharam nos últimos 7 dias.`,
      href: "/integracoes",
      action: "Ver faturação",
    });
  }
  for (const [name, active] of Object.entries(o.cron)) {
    if (!active)
      alerts.push({ text: `A tarefa agendada «${name}» está parada.` });
  }

  const icalTone: Tone = !o.app_url_ok
    ? "error"
    : o.ical.feeds === 0
      ? "warn"
      : o.ical.errors > 0
        ? "error"
        : cronOn("run-ical-sync")
          ? "on"
          : "off";
  const emailTone: Tone = !o.app_url_ok
    ? "error"
    : o.email.active_flows === 0
      ? "off"
      : !o.resend_ok
        ? "warn"
        : "on";

  return {
    alerts,
    lastStatusRun: relativeTime(o.settings.booking_status_last_run_at, now),
    ical: {
      tone: icalTone,
      label: {
        on: "Ativa",
        off: "Parada",
        warn: "Sem canais ligados",
        error: !o.app_url_ok ? "Parada" : "Com erros",
        always: "",
      }[icalTone],
      lastRun: relativeTime(o.settings.ical_last_run_at, now),
      lastSync: relativeTime(o.ical.last_synced_at, now),
    },
    email: {
      tone: emailTone,
      label: {
        on: "Ativa",
        off: "Sem fluxos ativos",
        warn: "Falta configurar envio",
        error: "Parada",
        always: "",
      }[emailTone],
      lastRun: relativeTime(o.settings.email_last_run_at, now),
      lastSent: relativeTime(o.email.last_sent_at, now),
    },
  };
}

function formatRunDate(iso: string): string {
  return new Intl.DateTimeFormat("pt-PT", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Lisbon",
  }).format(new Date(iso));
}

export function AutomacaoClient({
  overview,
  runs,
  canManage,
}: {
  overview: AutomationOverview | null;
  runs: AutomationRun[];
  canManage: boolean;
}) {
  if (!overview) {
    return (
      <div className="flex flex-col gap-6">
        <Header />
        <p className="rounded-lg border border-dashed border-border bg-canvas p-10 text-center text-body text-ink-subdued">
          Não foi possível carregar o estado das automações.
        </p>
      </div>
    );
  }

  const view = buildView(overview);

  return (
    <div className="flex flex-col gap-8">
      <Header />

      {view.alerts.length > 0 && (
        <section className="flex flex-col gap-2 rounded-lg border border-highlight/40 bg-highlight/8 p-4">
          <p className="flex items-center gap-2 text-body font-semibold text-ink">
            <AlertTriangle className="h-4 w-4 text-highlight" strokeWidth={2} />
            Precisa da tua atenção
          </p>
          <ul className="flex flex-col gap-1.5">
            {view.alerts.map((alert) => (
              <li
                key={alert.text}
                className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-muted"
              >
                <span>{alert.text}</span>
                {alert.href && (
                  <Link
                    href={alert.href}
                    className="flex items-center gap-1 font-semibold text-action hover:underline"
                  >
                    {alert.action}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-[18px] font-bold text-ink">
            Automações da operação
          </h2>
          <p className="mt-1 text-body text-ink-muted">
            Tudo o que a Noctiva faz sozinha, se está a funcionar e quando
            correu pela última vez.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <BookingStatusCard
            overview={overview}
            lastRun={view.lastStatusRun}
            canManage={canManage}
          />

          <AutomationCard
            icon={RefreshCw}
            title="Sincronização de canais"
            tone={view.ical.tone}
            status={view.ical.label}
            description="Importa as reservas da Booking.com e do Airbnb pelos calendários iCal, a cada 15 minutos."
            stats={[
              ["Canais ligados", formatNumber(overview.ical.feeds)],
              ["Última sincronização", view.ical.lastSync],
              ["Última verificação", view.ical.lastRun],
            ]}
            link={{
              href: "/alojamentos",
              label:
                overview.ical.feeds === 0 ? "Ligar canais" : "Gerir canais",
            }}
          />

          <AutomationCard
            icon={Mail}
            title="Emails automáticos"
            tone={view.email.tone}
            status={view.email.label}
            description="Envia os fluxos do Email marketing (confirmação, check-in online, códigos, avaliação) a cada 10 minutos."
            stats={[
              ["Fluxos ativos", formatNumber(overview.email.active_flows)],
              ["Enviados (30 dias)", formatNumber(overview.email.sent_30d)],
              ["Último envio", view.email.lastSent],
            ]}
            link={{ href: "/email-marketing", label: "Abrir Email marketing" }}
          />

          <AutomationCard
            icon={Receipt}
            title="Faturação TOC Online"
            tone={
              !overview.invoicing?.configured
                ? "off"
                : overview.invoicing.errors_7d > 0
                  ? "error"
                  : overview.invoicing.auto_issue
                    ? "on"
                    : "warn"
            }
            status={
              !overview.invoicing?.configured
                ? "Não ligada"
                : overview.invoicing.errors_7d > 0
                  ? "Com erros"
                  : overview.invoicing.auto_issue
                    ? "Automática"
                    : "Manual"
            }
            description="Emite a fatura certificada (TOC Online) quando a reserva fica concluída e a nota de crédito se for cancelada."
            stats={[
              [
                "Faturas emitidas (30 dias)",
                formatNumber(overview.invoicing?.issued_30d ?? 0),
              ],
              [
                "Concluídas por faturar (30 dias)",
                formatNumber(overview.invoicing?.unbilled_30d ?? 0),
              ],
            ]}
            link={{
              href: "/integracoes",
              label: overview.invoicing?.configured
                ? "Configurar faturação"
                : "Ligar TOC Online",
            }}
          />

          <AutomationCard
            icon={Sparkles}
            title="Limpeza no checkout"
            tone="always"
            status="Sempre ativa"
            description="Cria a tarefa de limpeza no dia de saída de cada reserva, com a checklist do alojamento."
            stats={[
              [
                "Tarefas criadas (30 dias)",
                formatNumber(overview.cleaning_30d),
              ],
            ]}
            link={{ href: "/equipas", label: "Ver limpezas" }}
          />

          <AutomationCard
            icon={Wallet}
            title="Receita na caixa"
            tone="always"
            status="Sempre ativa"
            description="Quando uma reserva fica concluída, lança a receita no Fluxo de caixa; se for cancelada, retira-a."
            stats={[["Lançamentos (30 dias)", formatNumber(overview.cash_30d)]]}
            link={{ href: "/caixa", label: "Abrir Fluxo de caixa" }}
          />

          <AutomationCard
            icon={BarChart3}
            title="Custos de mão de obra"
            tone="always"
            status="Sempre ativa"
            description="Calcula o custo de cada limpeza e manutenção pelo tempo gasto × valor/hora de quem a fez."
            stats={[]}
            link={{ href: "/relatorios", label: "Ver nos Dados" }}
          />

          <AutomationCard
            icon={Users}
            title="Ficha do hóspede"
            tone="always"
            status="Sempre ativa"
            description="Atualiza nº de visitas, última estadia e valor gasto de cada hóspede a cada reserva ou pagamento."
            stats={[]}
            link={{ href: "/hospedes", label: "Abrir CRM" }}
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-[18px] font-bold text-ink">Histórico</h2>
          <p className="mt-1 text-body text-ink-muted">
            Cada vez que uma automação mudou alguma coisa — ou deu erro.
          </p>
        </div>
        {runs.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-canvas p-10 text-center text-body text-ink-subdued">
            Ainda sem execuções registadas. Assim que uma automação fizer alguma
            alteração, aparece aqui.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-canvas shadow-card">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase text-ink-subdued">
                  <th className="px-4">Quando</th>
                  <th className="px-4">Automação</th>
                  <th className="px-4">Resultado</th>
                  <th className="px-4">Detalhe</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => {
                  const Icon = KIND_ICONS[run.automation];
                  return (
                    <tr
                      key={run.id}
                      className="border-b border-border text-body last:border-0"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12px] text-ink-muted">
                        {formatRunDate(run.ran_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="flex items-center gap-2 font-semibold text-ink">
                          <Icon
                            className="h-4 w-4 text-action"
                            strokeWidth={1.8}
                          />
                          {AUTOMATION_LABELS[run.automation]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {run.status === "ok" ? (
                          <span className="inline-flex items-center gap-1 rounded-pill bg-success/12 px-2.5 py-0.5 text-[12px] font-semibold text-success">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Concluída
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-pill bg-error/12 px-2.5 py-0.5 text-[12px] font-semibold text-error">
                            <XCircle className="h-3.5 w-3.5" />
                            Erro
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {run.summary}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Header() {
  return (
    <div>
      <h1 className="text-[24px] font-bold text-ink">Automação</h1>
      <p className="mt-1 text-body text-ink-muted">
        O que a Noctiva faz sozinha por ti — e se está tudo a funcionar.
      </p>
    </div>
  );
}

function StatusPill({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-[11px] font-semibold ${TONE_STYLES[tone]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

function CardShell({
  icon: Icon,
  title,
  tone,
  status,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  tone: Tone;
  status: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <article className="nx-card flex flex-col gap-4 rounded-lg border border-border bg-canvas p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <span className="nx-card-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface-1 text-action">
          <Icon className="h-4 w-4" strokeWidth={1.7} />
        </span>
        <StatusPill tone={tone} label={status} />
      </div>
      <div>
        <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
          {description}
        </p>
      </div>
      {children}
    </article>
  );
}

function Stats({ stats }: { stats: [string, string][] }) {
  if (stats.length === 0) return null;
  return (
    <dl className="flex flex-col gap-1.5 border-t border-border pt-3 text-[12px]">
      {stats.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-3">
          <dt className="text-ink-subdued">{label}</dt>
          <dd className="font-semibold text-ink" suppressHydrationWarning>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function AutomationCard({
  icon,
  title,
  tone,
  status,
  description,
  stats,
  link,
}: {
  icon: LucideIcon;
  title: string;
  tone: Tone;
  status: string;
  description: string;
  stats: [string, string][];
  link: { href: string; label: string };
}) {
  return (
    <CardShell
      icon={icon}
      title={title}
      tone={tone}
      status={status}
      description={description}
    >
      <Stats stats={stats} />
      <Link
        href={link.href}
        className="mt-auto flex w-fit items-center gap-1 text-[13px] font-semibold text-action hover:underline"
      >
        {link.label}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </CardShell>
  );
}

// Única automação que se liga/desliga aqui: os estados das reservas.
function BookingStatusCard({
  overview,
  lastRun,
  canManage,
}: {
  overview: AutomationOverview;
  lastRun: string;
  canManage: boolean;
}) {
  const enabled = overview.settings.booking_status_enabled;
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();

  function run(task: () => ReturnType<typeof runBookingStatusNow>) {
    setMessage(null);
    startTransition(async () => {
      const result = await task();
      if ("error" in result) {
        setMessage({ ok: false, text: result.error });
        return;
      }
      setMessage({
        ok: true,
        text:
          result.changed > 0
            ? `${result.changed} reserva(s) atualizada(s).`
            : "Tudo em dia — nenhuma reserva precisava de mudar.",
      });
    });
  }

  return (
    <CardShell
      icon={CalendarSync}
      title="Estados das reservas"
      tone={enabled ? "on" : "off"}
      status={enabled ? "Ativa" : "Desligada"}
      description="Confirmada → Em curso à hora de check-in; → Concluída à hora de checkout (lança a receita na caixa). Pedidos pendentes nunca são mexidos."
    >
      <Stats
        stats={[
          ["Reservas atualizadas (30 dias)", formatNumber(overview.status_30d)],
          ["Última verificação", enabled ? lastRun : "—"],
        ]}
      />
      {message && (
        <p
          aria-live="polite"
          className={`text-[12px] ${message.ok ? "text-success" : "text-error"}`}
        >
          {message.text}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          disabled={!canManage || isPending}
          onClick={() => run(() => setBookingStatusAutomation(!enabled))}
          title={canManage ? undefined : "Precisas da permissão Automação"}
          className="flex items-center gap-2 text-[13px] font-semibold text-ink disabled:opacity-60"
        >
          <span
            className={`relative h-5 w-9 rounded-pill transition-colors duration-base ${
              enabled ? "bg-success" : "bg-surface-2"
            }`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-card transition-[left] duration-base ${
                enabled ? "left-[18px]" : "left-0.5"
              }`}
            />
          </span>
          {enabled ? "Ligada" : "Ligar"}
        </button>
        {enabled && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => run(runBookingStatusNow)}
            className="ml-auto flex min-h-9 items-center gap-1.5 rounded-md border border-border px-3 text-[13px] font-semibold text-ink hover:bg-surface-1 disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5" />
            {isPending ? "A correr…" : "Correr agora"}
          </button>
        )}
      </div>
    </CardShell>
  );
}
