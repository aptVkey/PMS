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
  { name: "Papel", hex: "#FAF7F2", role: "Fundo da aplicação", ink: "#1d1a16" },
  { name: "Linho", hex: "#F1EBE2", role: "Superfícies", ink: "#1d1a16" },
  { name: "Areia", hex: "#E8DFD2", role: "Painéis e realces", ink: "#1d1a16" },
  {
    name: "Argila",
    hex: "#DDD2C2",
    role: "Arestas e divisórias",
    ink: "#1d1a16",
  },
  { name: "Tinta", hex: "#1D1A16", role: "Texto principal", ink: "#faf7f2" },
  {
    name: "Terracota",
    hex: "#A3462A",
    role: "Marca · ação · foco",
    ink: "#ffffff",
  },
  { name: "Ocre", hex: "#C07A26", role: "Destaque · pendente", ink: "#ffffff" },
  { name: "Ardósia", hex: "#4F6A86", role: "Dados · em curso", ink: "#ffffff" },
  { name: "Folha", hex: "#2F7A3A", role: "Sucesso · receita", ink: "#ffffff" },
  { name: "Brasa", hex: "#B3261E", role: "Erro · cancelado", ink: "#ffffff" },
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
    trait: "Calmo",
    text: "Operação a correr não é motivo de alarme. Avisamos só o que pede ação — e dizemos qual.",
  },
  {
    trait: "Caloroso",
    text: "Falamos como um bom anfitrião: tratamento por tu, frases curtas, nunca jargão técnico.",
  },
  {
    trait: "Preciso",
    text: "Números primeiro, adjetivos depois. Dizemos “3 check-ins hoje”, não “um dia movimentado”.",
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
    name: "Elevação",
    spec: "260 ms · hover",
    text: "Os cartões elevam-se 2 px e uma linha de terracota percorre o topo.",
  },
  {
    name: "Porta",
    spec: "1,5 s · uma vez",
    text: "A porta desenha-se, o i entra e a luz acende no fim.",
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
          <h2 className="mt-3 font-serif text-[40px] font-normal leading-none tracking-[-0.01em] md:text-[52px]">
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
            Brand book · v2.0 · 2026
          </span>
          <Link
            href="/marca/apresentacao"
            className="hidden rounded-pill border border-border bg-canvas/70 px-4 py-2 text-[12px] font-semibold text-ink transition-colors hover:border-action hover:text-action md:inline-flex"
          >
            Apresentação
          </Link>
          <a
            href="/brand/idlora-brand-book.pdf"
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
            className="pointer-events-none absolute right-[-10%] top-1/2 -z-10 h-[680px] w-[680px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(192,122,38,0.16),transparent_60%)] blur-2xl"
          />
          <div className="nx-page flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-ink-subdued">
                <span className="nx-live !h-1.5 !w-1.5" />
                PMS · CRM · Reservas diretas
              </p>
              <h1 className="mt-6 font-serif text-[clamp(88px,17vw,260px)] font-normal leading-[0.8] tracking-[-0.03em]">
                idlora<span className="text-action">.</span>
              </h1>
              <p className="mt-8 font-serif text-[clamp(32px,4.4vw,60px)] leading-none">
                <em className="text-action">{BRAND.slogan}</em>
              </p>
              <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-ink-muted">
                {BRAND.motto} {BRAND.description}
              </p>
            </div>
            <BrandMark
              size={176}
              animated
              title={`Símbolo ${BRAND.name}`}
              className="shrink-0 drop-shadow-[0_30px_60px_rgba(163,70,42,0.25)]"
            />
          </div>
        </section>

        {/* 01 — Nome */}
        <Section
          index="01 — Nome"
          title="Idlora"
          kicker="Uma palavra, seis letras, igual em qualquer língua. idlora.com."
        >
          <Reveal>
            <p className="font-serif text-[clamp(48px,7vw,96px)] leading-none text-ink">
              <span>idl</span>
              <span className="text-ink-subdued">·</span>
              <span className="text-action">ora</span>
            </p>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                k: "idle",
                v: "Do inglês: em descanso, sem nada para fazer. É a promessa da estadia — aqui o tempo abranda.",
              },
              {
                k: "-ora",
                v: "De “hora” e “agora”: a hora de parar. Por trás, uma plataforma que trabalha sozinha — canais, pagamentos, check-in — para que isso aconteça.",
              },
              {
                k: "Som",
                v: "i-DLÓ-ra. Três sílabas, acento claro, sem ambiguidade em português, inglês, espanhol ou francês.",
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
          kicker="O slogan fala com o hóspede. O mote explica o produto a quem gere."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-lg border border-border bg-canvas p-8 shadow-card">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-subdued">
                  Slogan
                </p>
                <p className="mt-6 font-serif text-[clamp(40px,5vw,68px)] leading-[0.95]">
                  Fica mais
                  <br />
                  <em className="text-action">um pouco.</em>
                </p>
                <p className="mt-6 font-mono text-[12px] text-ink-subdued">
                  EN · {BRAND.sloganEn}
                </p>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <div className="h-full rounded-lg border border-border bg-canvas p-8 shadow-card">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-subdued">
                  Mote
                </p>
                <p className="mt-6 font-serif text-[clamp(32px,3.8vw,52px)] leading-[1.02]">
                  Alojamento local,
                  <br />
                  sem pressa.
                </p>
                <p className="mt-6 font-mono text-[12px] text-ink-subdued">
                  EN · {BRAND.mottoEn}
                </p>
              </div>
            </Reveal>
          </div>
          <Reveal className="mt-4">
            <blockquote className="rounded-lg border border-border bg-gradient-to-br from-canvas to-surface-2 p-8 text-[18px] leading-relaxed text-ink-muted md:p-10 md:text-[22px]">
              <span className="font-serif text-[1.15em] text-ink">
                Manifesto.
              </span>{" "}
              Uma boa estadia não se mede em noites vendidas, mas no momento em
              que o hóspede pensa «podíamos ficar mais um dia». A Idlora trata
              das reservas, dos canais, dos pagamentos e do check-in sozinha —
              para que quem gere tenha tempo para receber, e quem chega tenha
              tempo para ficar.
            </blockquote>
          </Reveal>
        </Section>

        {/* 03 — Logótipo */}
        <Section
          index="03 — Logótipo"
          title="Uma porta, uma luz"
          kicker="Uma porta em arco: a casa. Lá dentro, um i minúsculo: o hóspede que chega. O ponto do i é a luz que deixamos acesa à espera dele."
        >
          <Reveal>
            <div className="relative grid place-items-center overflow-hidden rounded-lg border border-border bg-canvas py-16 shadow-card">
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(rgba(29,26,22,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(29,26,22,0.05)_1px,transparent_1px)] bg-[size:24px_24px]"
              />
              <BrandMark size={220} animated className="relative" />
              <p className="absolute bottom-4 left-5 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-subdued">
                Grelha 32 × 32 · raio 9 · traço 2,4 · luz ⌀ 3,9
              </p>
            </div>
          </Reveal>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Reveal>
              <div className="grid h-40 place-items-center rounded-lg border border-border bg-[#faf7f2]">
                <BrandLogo size={36} wordClassName="text-[#1d1a16]" />
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subdued">
                Principal · sobre Papel
              </p>
            </Reveal>
            <Reveal delay={80}>
              <div
                className="grid h-40 place-items-center rounded-lg bg-[#1d1a16]"
                style={
                  {
                    "--nx-mark-bg": "#faf7f2",
                    "--nx-mark-ink": "#1d1a16",
                    "--nx-mark-accent": "#a3462a",
                  } as React.CSSProperties
                }
              >
                <BrandLogo
                  size={36}
                  wordClassName="text-[#faf7f2] [&>span]:!text-[#e07a52]"
                />
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subdued">
                Invertido · sobre Tinta
              </p>
            </Reveal>
            <Reveal delay={160}>
              <div
                className="grid h-40 place-items-center rounded-lg bg-[#a3462a]"
                style={
                  {
                    "--nx-mark-bg": "#faf7f2",
                    "--nx-mark-ink": "#1d1a16",
                    "--nx-mark-accent": "#a3462a",
                  } as React.CSSProperties
                }
              >
                <BrandLogo
                  size={36}
                  wordClassName="text-[#faf7f2] [&>span]:!text-[#faf7f2]"
                />
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subdued">
                Campanha · sobre Terracota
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
                Tamanho mínimo 16 px. Área de proteção igual ao diâmetro da luz
                à volta do símbolo. Nunca rodar, esticar nem trocar a cor da luz
                fora da paleta.
              </p>
            </div>
          </Reveal>
        </Section>

        {/* 04 — Cor */}
        <Section
          index="04 — Cor"
          title="Papel e terracota"
          kicker="Fundos de papel quente para os dados respirarem. Uma só cor de marca para tudo o que é ação — se é terracota, clica-se."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {COLORS.map((color, index) => (
              <Reveal key={color.name} delay={(index % 3) * 60}>
                <div
                  className="nx-card flex aspect-[4/3] flex-col justify-between rounded-lg border border-[#1d1a16]/10 p-4"
                  style={{ background: color.hex, color: color.ink }}
                >
                  <p className="font-serif text-[22px] leading-none">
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
          title="Instrument Serif & Inter Tight"
          kicker="Uma serifada editorial para títulos — calma, de revista. Uma sans compacta para a interface, com algarismos tabulares nos números."
        >
          <Reveal>
            <div className="rounded-lg border border-border bg-canvas p-8 shadow-card">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-subdued">
                Instrument Serif · Regular e Itálico · títulos
              </p>
              <p className="mt-4 font-serif text-[clamp(56px,8vw,120px)] leading-[0.9]">
                Aa Bb <em className="text-action">0123</em>
              </p>
              <p className="mt-6 max-w-2xl text-[16px] leading-relaxed text-ink-muted">
                Títulos de página, secções e momentos de marca. O itálico em
                terracota marca a palavra que importa: “Fica mais{" "}
                <em className="font-serif text-[1.1em] text-action">
                  um pouco.
                </em>
                ”
              </p>
            </div>
          </Reveal>
          <Reveal className="mt-4">
            <div className="rounded-lg border border-border bg-canvas p-8 shadow-card">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-subdued">
                Inter Tight · interface, etiquetas, dados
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
          title="Calma à superfície"
          kicker="Papel claro, números grandes, um ponto de terracota onde o olhar deve ir. Valores ilustrativos."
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
                    <p className="font-serif text-[24px] leading-none">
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
                  <p className="font-serif text-[28px] leading-none text-ink">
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
