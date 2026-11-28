import type { Metadata } from "next";
import Link from "next/link";
import { BedDouble, CalendarCheck, TrendingUp, Wallet } from "lucide-react";
import { BrandLogo, BrandMark } from "@/components/brand/logo";
import { KpiCard } from "@/components/kpi-card";
import { RevenueChart } from "@/components/revenue-chart";
import type { RevenuePoint } from "@/lib/reporting";
import { Reveal } from "@/components/site/reveal";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Marca",
  description: `Brand book ${BRAND.name}: nome, slogan, logótipo, cor, tipografia e movimento.`,
};

const COLORS = [
  { name: "Noite", hex: "#090B10", role: "Fundo da aplicação", ink: "#eef1f6" },
  {
    name: "Painel",
    hex: "#10131A",
    role: "Cartões e superfícies",
    ink: "#eef1f6",
  },
  {
    name: "Grafite",
    hex: "#242A37",
    role: "Arestas e divisórias",
    ink: "#eef1f6",
  },
  { name: "Névoa", hex: "#EEF1F6", role: "Texto principal", ink: "#090b10" },
  {
    name: "Sinal",
    hex: "#D1FE49",
    role: "Marca · ação · foco",
    ink: "#0a0d06",
  },
  {
    name: "Aurora",
    hex: "#8F8CFF",
    role: "Acento secundário · dados",
    ink: "#0a0d06",
  },
  { name: "Âmbar", hex: "#FFB547", role: "Pendente · atenção", ink: "#1d1505" },
  { name: "Maré", hex: "#3EE09A", role: "Sucesso · receita", ink: "#04140c" },
  { name: "Brasa", hex: "#FF5D6E", role: "Erro · cancelado", ink: "#1a0508" },
];

// Valores ilustrativos para a demonstração do gráfico de receita.
const SAMPLE_REVENUE: RevenuePoint[] = [
  ["jan", "janeiro 2026", 2140, 1890],
  ["fev", "fevereiro 2026", 2610, 2050],
  ["mar", "março 2026", 3380, 2720],
  ["abr", "abril 2026", 4720, 3910],
  ["mai", "maio 2026", 5260, 4480],
  ["jun", "junho 2026", 6890, 5720],
  ["jul", "julho 2026", 8930, 7640],
  ["ago", "agosto 2026", 9480, 8810],
  ["set", "setembro 2026", 6420, 5930],
  ["out", "outubro 2026", 4210, 3680],
  ["nov", "novembro 2026", 2980, 2460],
  ["dez", "dezembro 2026", 3190, 2870],
].map(([label, fullLabel, value, previous], index) => ({
  start: `2026-${String(index + 1).padStart(2, "0")}-01`,
  end: `2026-${String(index + 1).padStart(2, "0")}-28`,
  label: label as string,
  fullLabel: fullLabel as string,
  value: value as number,
  previous: previous as number,
}));

const VOICE = [
  {
    trait: "Preciso",
    text: "Números primeiro, adjetivos depois. Dizemos “3 check-ins hoje”, não “um dia movimentado”.",
  },
  {
    trait: "Calmo",
    text: "Operação a correr não é motivo de alarme. Avisamos só o que pede ação — e dizemos qual.",
  },
  {
    trait: "Confiante",
    text: "Frases curtas, verbos no imperativo, zero jargão técnico. Quem gere casas não tem tempo a perder.",
  },
];

const MOTION = [
  {
    name: "Entrada",
    spec: "620 ms · ease-out-expo",
    text: "Cada página sobe 10 px e acende. Os blocos entram em cascata de 50 ms.",
  },
  {
    name: "Pulso",
    spec: "2,2 s · loop",
    text: "O ponto vivo confirma que o sistema está ligado — o batimento da operação.",
  },
  {
    name: "Aresta de luz",
    spec: "260 ms · hover",
    text: "Os cartões elevam-se 2 px e uma linha de Sinal percorre o topo.",
  },
  {
    name: "Traço",
    spec: "1,3 s · uma vez",
    text: "O símbolo desenha-se num só traço e a estrela acende no fim.",
  },
];

function Section({
  index,
  title,
  kicker,
  children,
}: {
  index: string;
  title: string;
  kicker: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-border py-20 md:py-28">
      <div className="grid gap-10 lg:grid-cols-[280px_1fr] lg:gap-16">
        <Reveal className="lg:sticky lg:top-10 lg:self-start">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-action">
            {index}
          </p>
          <h2 className="mt-3 text-[34px] font-semibold leading-none tracking-[-0.05em] md:text-[44px]">
            {title}
          </h2>
          <p className="mt-4 max-w-[260px] text-[14px] leading-relaxed text-ink-subdued">
            {kicker}
          </p>
        </Reveal>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

export default function BrandPage() {
  return (
    <div className="nx-brand relative isolate min-h-svh overflow-x-clip bg-surface-1 text-ink">
      <div aria-hidden className="nx-ambient" />
      <noscript>
        <style>{`.site-reveal{opacity:1!important;transform:none!important}`}</style>
      </noscript>

      <header className="mx-auto flex max-w-[1280px] items-center justify-between px-5 py-6 md:px-10">
        <BrandLogo size={28} wordClassName="text-ink" />
        <div className="flex items-center gap-4">
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-ink-subdued sm:inline">
            Brand book · v1.0 · 2026
          </span>
          <Link
            href="/marca/apresentacao"
            className="hidden rounded-pill border border-border bg-canvas/70 px-4 py-2 text-[12px] font-semibold text-ink transition-colors hover:border-action hover:text-action md:inline-flex"
          >
            Apresentação
          </Link>
          <a
            href="/brand/noctiva-brand-book.pdf"
            download
            className="rounded-pill bg-action px-4 py-2 text-[12px] font-semibold text-on-primary transition-colors hover:bg-action-hover"
          >
            PDF ↓
          </a>
          <Link
            href="/"
            className="rounded-pill border border-border bg-canvas/70 px-4 py-2 text-[12px] font-semibold text-ink transition-colors hover:border-action hover:text-action"
          >
            Abrir a plataforma →
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-5 md:px-10">
        {/* Hero */}
        <section className="relative flex min-h-[78svh] flex-col justify-center py-16">
          <div
            aria-hidden
            className="pointer-events-none absolute right-[-10%] top-1/2 -z-10 h-[680px] w-[680px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(209,254,73,0.12),transparent_60%)] blur-2xl"
          />
          <div className="nx-page flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-ink-subdued">
                <span className="nx-live !h-1.5 !w-1.5" />
                PMS · CRM · Motor de reservas
              </p>
              <h1 className="mt-6 text-[clamp(72px,15vw,220px)] font-semibold leading-[0.82] tracking-[-0.075em]">
                noctiva
              </h1>
              <p className="mt-8 text-[clamp(28px,4vw,52px)] font-semibold leading-none tracking-[-0.05em]">
                <span className="nx-gradient-text">{BRAND.slogan}</span>
              </p>
              <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-ink-muted">
                {BRAND.motto} {BRAND.description}
              </p>
            </div>
            <BrandMark
              size={176}
              animated
              title="Símbolo Noctiva"
              className="shrink-0 drop-shadow-[0_30px_80px_rgba(209,254,73,0.18)]"
            />
          </div>
        </section>

        {/* 01 — Nome */}
        <Section
          index="01 — Nome"
          title="Noctiva"
          kicker="Uma palavra, sete letras, legível em qualquer língua."
        >
          <Reveal>
            <p className="font-mono text-[clamp(28px,5vw,64px)] font-medium tracking-[-0.04em] text-ink">
              <span className="text-ink">nocti</span>
              <span className="text-ink-subdued">·</span>
              <span className="text-action">va</span>
            </p>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                k: "nox, noctis",
                v: "Do latim: noite. É a unidade do negócio — cada noite vendida é receita, cada noite do hóspede é a experiência.",
              },
              {
                k: "-iva",
                v: "De ativa e viva. Uma plataforma que trabalha enquanto dormes: sincroniza canais, envia e-mails, cobra, avisa.",
              },
              {
                k: "Som",
                v: "Nok-TEE-va. Três sílabas, acento claro, sem ambiguidade em português, inglês, espanhol ou francês.",
              },
            ].map((item, index) => (
              <Reveal key={item.k} delay={index * 80}>
                <div className="nx-card h-full rounded-lg border border-border bg-canvas p-6 shadow-card">
                  <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-action">
                    {item.k}
                  </p>
                  <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">
                    {item.v}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </Section>

        {/* 02 — Mote e slogan */}
        <Section
          index="02 — Mote"
          title="O que dizemos"
          kicker="O slogan vende a ideia. O mote explica o produto."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-lg border border-border bg-canvas p-8 shadow-card">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-subdued">
                  Slogan
                </p>
                <p className="mt-6 text-[clamp(36px,4.5vw,60px)] font-semibold leading-[0.95] tracking-[-0.055em]">
                  Cada noite
                  <br />
                  <span className="text-action">conta.</span>
                </p>
                <p className="mt-6 font-mono text-[12px] text-ink-subdued">
                  EN · Every night counts.
                </p>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <div className="h-full rounded-lg border border-border bg-canvas p-8 shadow-card">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-subdued">
                  Mote
                </p>
                <p className="mt-6 text-[clamp(28px,3.4vw,44px)] font-semibold leading-[1.02] tracking-[-0.05em]">
                  O terminal do
                  <br />
                  alojamento local.
                </p>
                <p className="mt-6 font-mono text-[12px] text-ink-subdued">
                  EN · The terminal for short-term rentals.
                </p>
              </div>
            </Reveal>
          </div>
          <Reveal className="mt-4">
            <blockquote className="rounded-lg border border-border bg-gradient-to-br from-canvas to-surface-2 p-8 text-[18px] leading-relaxed text-ink-muted md:p-10 md:text-[22px]">
              <span className="text-ink">Manifesto.</span> Gerir casas é gerir
              um portfólio: ocupação, preço, canais, risco. Merecia as
              ferramentas de uma mesa de trading — dados ao segundo, decisões
              num clique, nada a esconder. A Noctiva junta reservas, hóspedes e
              receita num só ecrã, para que cada noite renda o que vale.
            </blockquote>
          </Reveal>
        </Section>

        {/* 03 — Logótipo */}
        <Section
          index="03 — Logótipo"
          title="Um traço, uma estrela"
          kicker="O N desenha-se sem levantar a caneta. O último segmento sobe como uma curva de receita e termina numa estrela: a noite vendida."
        >
          <Reveal>
            <div className="relative grid place-items-center overflow-hidden rounded-lg border border-border bg-canvas py-16 shadow-card">
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:24px_24px]"
              />
              <BrandMark size={220} animated className="relative" />
              <p className="absolute bottom-4 left-5 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-subdued">
                Grelha 32 × 32 · raio 9 · traço 2,6
              </p>
            </div>
          </Reveal>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Reveal>
              <div className="grid h-40 place-items-center rounded-lg border border-border bg-[#090b10]">
                <BrandLogo size={36} wordClassName="text-[#eef1f6]" />
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subdued">
                Principal · sobre Noite
              </p>
            </Reveal>
            <Reveal delay={80}>
              <div
                className="grid h-40 place-items-center rounded-lg bg-[#eef1f6]"
                style={
                  {
                    "--nx-mark-bg": "#090b10",
                    "--nx-mark-rim": "transparent",
                  } as React.CSSProperties
                }
              >
                <BrandLogo size={36} wordClassName="text-[#090b10]" />
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subdued">
                Invertido · sobre Névoa
              </p>
            </Reveal>
            <Reveal delay={160}>
              <div
                className="grid h-40 place-items-center rounded-lg bg-[#d1fe49]"
                style={
                  {
                    "--nx-mark-bg": "#0a0d06",
                    "--nx-mark-rim": "transparent",
                    "--nx-mark-accent": "#d1fe49",
                  } as React.CSSProperties
                }
              >
                <BrandLogo size={36} wordClassName="text-[#0a0d06]" />
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subdued">
                Campanha · sobre Sinal
              </p>
            </Reveal>
          </div>
          <Reveal className="mt-4">
            <div className="flex flex-wrap items-end gap-8 rounded-lg border border-border bg-canvas p-6">
              {[64, 40, 24, 16].map((size) => (
                <div key={size} className="flex flex-col items-center gap-2">
                  <BrandMark size={size} />
                  <span className="font-mono text-[10px] text-ink-subdued">
                    {size}px
                  </span>
                </div>
              ))}
              <p className="ml-auto max-w-xs text-[13px] leading-relaxed text-ink-subdued">
                Tamanho mínimo 16 px. Área de proteção igual à altura da estrela
                à volta do símbolo. Nunca rodar, esticar nem trocar a cor da
                estrela fora da paleta.
              </p>
            </div>
          </Reveal>
        </Section>

        {/* 04 — Cor */}
        <Section
          index="04 — Cor"
          title="Noite e sinal"
          kicker="Fundos profundos para os dados respirarem. Uma só cor de sinal para tudo o que é ação — se brilha, clica-se."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {COLORS.map((color, index) => (
              <Reveal key={color.name} delay={(index % 3) * 60}>
                <div
                  className="nx-card flex aspect-[4/3] flex-col justify-between rounded-lg border border-white/5 p-4"
                  style={{ background: color.hex, color: color.ink }}
                >
                  <p className="text-[18px] font-semibold tracking-[-0.03em]">
                    {color.name}
                  </p>
                  <div className="font-mono text-[11px] leading-relaxed opacity-80">
                    <p>{color.hex}</p>
                    <p className="hidden sm:block">{color.role}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Section>

        {/* 05 — Tipografia */}
        <Section
          index="05 — Tipografia"
          title="Geist & Geist Mono"
          kicker="Uma sans geométrica para ler depressa; uma mono para números que não dançam."
        >
          <Reveal>
            <div className="rounded-lg border border-border bg-canvas p-8 shadow-card">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-subdued">
                Geist · Semibold · −5% tracking
              </p>
              <p className="mt-4 text-[clamp(44px,7vw,96px)] font-semibold leading-[0.9] tracking-[-0.06em]">
                Aa Bb 0123
              </p>
              <p className="mt-6 max-w-2xl text-[16px] leading-relaxed text-ink-muted">
                Reservas, hóspedes, canais, preços e receita. Geist Regular a 14
                px para o corpo da interface; Semibold para títulos com tracking
                negativo.
              </p>
            </div>
          </Reveal>
          <Reveal className="mt-4">
            <div className="rounded-lg border border-border bg-canvas p-8 shadow-card">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-subdued">
                Geist Mono · dados, etiquetas, códigos
              </p>
              <div className="mt-5 grid gap-x-10 gap-y-3 font-mono text-[15px] tabular-nums sm:grid-cols-2">
                <p className="flex justify-between border-b border-border pb-2">
                  <span className="text-ink-subdued">ADR</span>
                  <span>€ 128,40</span>
                </p>
                <p className="flex justify-between border-b border-border pb-2">
                  <span className="text-ink-subdued">OCUPAÇÃO</span>
                  <span className="text-success">▲ 84,2%</span>
                </p>
                <p className="flex justify-between border-b border-border pb-2">
                  <span className="text-ink-subdued">REVPAR</span>
                  <span>€ 108,11</span>
                </p>
                <p className="flex justify-between border-b border-border pb-2">
                  <span className="text-ink-subdued">CANCEL.</span>
                  <span className="text-error">▼ 2,1%</span>
                </p>
              </div>
            </div>
          </Reveal>
        </Section>

        {/* 06 — Interface */}
        <Section
          index="06 — Interface"
          title="Mesa de operações"
          kicker="Painéis escuros, números grandes, uma linha de luz onde o olhar deve ir. Valores ilustrativos."
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Receita"
              value="€ 48 210"
              icon={Wallet}
              comparison={{
                delta: 12.4,
                unit: "%",
                previous: "€ 42 890",
                hasBase: true,
              }}
            />
            <KpiCard
              label="Ocupação"
              value="84,2%"
              icon={BedDouble}
              comparison={{
                delta: 3.1,
                unit: "pp",
                previous: "81,1%",
                hasBase: true,
              }}
            />
            <KpiCard
              label="Reservas"
              value="312"
              icon={CalendarCheck}
              comparison={{
                delta: -1.8,
                unit: "%",
                previous: "318",
                hasBase: true,
              }}
            />
            <KpiCard
              label="RevPAR"
              value="€ 108"
              icon={TrendingUp}
              comparison={{
                delta: 9.6,
                unit: "%",
                previous: "€ 98",
                hasBase: true,
              }}
            />
          </div>
          <div className="mt-4">
            <RevenueChart
              granularity="mes"
              showPrevious
              points={SAMPLE_REVENUE}
            />
          </div>
        </Section>

        {/* 07 — Movimento */}
        <Section
          index="07 — Movimento"
          title="Suave, nunca lento"
          kicker="A animação explica o que mudou. Tudo respeita a preferência de movimento reduzido do sistema."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {MOTION.map((item, index) => (
              <Reveal key={item.name} delay={(index % 2) * 80}>
                <div className="nx-card h-full rounded-lg border border-border bg-canvas p-6 shadow-card">
                  <div className="flex items-center justify-between">
                    <p className="text-[18px] font-semibold tracking-[-0.03em]">
                      {item.name}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-action">
                      {item.spec}
                    </p>
                  </div>
                  <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">
                    {item.text}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </Section>

        {/* 08 — Voz */}
        <Section
          index="08 — Voz"
          title="Como falamos"
          kicker="Português de Portugal, tratamento por tu, frases curtas."
        >
          <div className="grid gap-4 md:grid-cols-3">
            {VOICE.map((item, index) => (
              <Reveal key={item.trait} delay={index * 80}>
                <div className="h-full rounded-lg border border-border bg-canvas p-6 shadow-card">
                  <p className="text-[22px] font-semibold tracking-[-0.04em] text-ink">
                    {item.trait}
                  </p>
                  <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">
                    {item.text}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-4">
            <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2">
              <div className="bg-canvas p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-success">
                  Sim
                </p>
                <p className="mt-3 text-[15px] text-ink">
                  “2 reservas por pagar. Envia o link agora.”
                </p>
              </div>
              <div className="bg-canvas p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-error">
                  Não
                </p>
                <p className="mt-3 text-[15px] text-ink-subdued">
                  “Atenção! Foram detetadas inconsistências nos pagamentos.”
                </p>
              </div>
            </div>
          </Reveal>
        </Section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-5 py-12 md:flex-row md:items-center md:px-10">
          <BrandLogo size={28} wordClassName="text-ink" />
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-subdued">
            {BRAND.slogan} · {BRAND.motto}
          </p>
        </div>
      </footer>
    </div>
  );
}
