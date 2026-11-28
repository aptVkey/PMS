import type { Metadata } from "next";
import { BrandLogo, BrandMark } from "@/components/brand/logo";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Apresentação da marca",
  description: `Apresentação da marca ${BRAND.name} em formato 16:9 (também exportada em PDF).`,
};

// Medidas pensadas para um diapositivo de 1920 px de largura e escaladas com
// unidades de container: o mesmo layout serve o ecrã e o PDF (1920 × 1080).
const px = (value: number) => `calc(${value} * 100cqw / 1920)`;

const TOTAL = 16;

const COLORS = [
  { name: "Noite", hex: "#090B10", role: "Fundo", ink: "#eef1f6", big: true },
  {
    name: "Sinal",
    hex: "#D1FE49",
    role: "Marca · ação",
    ink: "#0a0d06",
    big: true,
  },
  {
    name: "Painel",
    hex: "#10131A",
    role: "Superfícies",
    ink: "#eef1f6",
    wide: true,
  },
  { name: "Grafite", hex: "#242A37", role: "Arestas", ink: "#eef1f6" },
  { name: "Névoa", hex: "#EEF1F6", role: "Texto", ink: "#090b10" },
  {
    name: "Aurora",
    hex: "#8F8CFF",
    role: "Dados · secundário",
    ink: "#0a0d06",
  },
  { name: "Âmbar", hex: "#FFB547", role: "Atenção", ink: "#1d1505" },
  { name: "Maré", hex: "#3EE09A", role: "Sucesso", ink: "#04140c" },
  { name: "Brasa", hex: "#FF5D6E", role: "Erro", ink: "#1a0508" },
];

function Slide({
  n,
  section,
  children,
  className = "",
  tone = "dark",
}: {
  n: number;
  section?: string;
  children: React.ReactNode;
  className?: string;
  tone?: "dark" | "signal" | "light";
}) {
  const toneClass =
    tone === "signal"
      ? "bg-[#d1fe49] text-[#0a0d06]"
      : tone === "light"
        ? "bg-[#eef1f6] text-[#090b10]"
        : "bg-[#090b10] text-[#eef1f6]";
  const muted = tone === "dark" ? "text-[#838b9b]" : "text-current opacity-60";
  return (
    <section className={`nx-slide ${toneClass}`}>
      <div
        className={`relative flex h-full w-full flex-col ${className}`}
        style={{ padding: `${px(96)} ${px(120)}` }}
      >
        {children}
        <footer
          className={`absolute inset-x-0 bottom-0 flex items-center justify-between font-mono uppercase ${muted}`}
          style={{
            padding: `0 ${px(120)} ${px(56)}`,
            fontSize: px(15),
            letterSpacing: "0.18em",
          }}
        >
          <span>
            {BRAND.name} · Brand book{section ? ` · ${section}` : ""}
          </span>
          <span>
            {String(n).padStart(2, "0")} / {TOTAL}
          </span>
        </footer>
      </div>
    </section>
  );
}

function Eyebrow({
  children,
  className = "text-[#d1fe49]",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`font-mono uppercase ${className}`}
      style={{ fontSize: px(18), letterSpacing: "0.2em" }}
    >
      {children}
    </p>
  );
}

function Title({
  children,
  size = 120,
  className = "",
}: {
  children: React.ReactNode;
  size?: number;
  className?: string;
}) {
  return (
    <h2
      className={`font-semibold ${className}`}
      style={{
        fontSize: px(size),
        lineHeight: 0.92,
        letterSpacing: "-0.055em",
        marginTop: px(28),
      }}
    >
      {children}
    </h2>
  );
}

function Body({
  children,
  className = "text-[#a9b0bd]",
  size = 26,
}: {
  children: React.ReactNode;
  className?: string;
  size?: number;
}) {
  return (
    <p
      className={className}
      style={{ fontSize: px(size), lineHeight: 1.5, marginTop: px(28) }}
    >
      {children}
    </p>
  );
}

function Panel({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`border border-[#242a37] bg-[#10131a] ${className}`}
      style={{ borderRadius: px(24), padding: px(40), ...style }}
    >
      {children}
    </div>
  );
}

function Grid() {
  return (
    <div
      aria-hidden
      className="absolute inset-0"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
        backgroundSize: `${px(80)} ${px(80)}`,
        maskImage:
          "radial-gradient(ellipse 80% 70% at 50% 30%, #000 30%, transparent 80%)",
      }}
    />
  );
}

export default function BrandPresentation() {
  return (
    <div className="nx-deck">
      {/* 01 — Capa */}
      <Slide n={1}>
        <Grid />
        <div
          aria-hidden
          className="absolute rounded-full"
          style={{
            right: px(-200),
            top: px(-160),
            width: px(1100),
            height: px(1100),
            background:
              "radial-gradient(circle, rgba(143,140,255,0.28), transparent 62%)",
          }}
        />
        <div
          aria-hidden
          className="absolute rounded-full"
          style={{
            left: px(200),
            bottom: px(-500),
            width: px(900),
            height: px(900),
            background:
              "radial-gradient(circle, rgba(209,254,73,0.14), transparent 62%)",
          }}
        />
        <div className="relative flex items-center justify-between">
          <BrandLogo size={48} wordClassName="text-[#eef1f6]" />
          <Eyebrow className="text-[#838b9b]">Brand book · v1.0 · 2026</Eyebrow>
        </div>
        <div className="relative mt-auto" style={{ marginBottom: px(80) }}>
          <Eyebrow>PMS · CRM · Motor de reservas</Eyebrow>
          <h1
            className="font-semibold"
            style={{
              fontSize: px(360),
              lineHeight: 0.8,
              letterSpacing: "-0.075em",
              marginTop: px(36),
            }}
          >
            noctiva
          </h1>
          <p
            className="font-semibold"
            style={{
              fontSize: px(84),
              letterSpacing: "-0.05em",
              marginTop: px(40),
            }}
          >
            Cada noite <span className="text-[#d1fe49]">conta.</span>
          </p>
        </div>
      </Slide>

      {/* 02 — Índice */}
      <Slide n={2} section="Índice">
        <Eyebrow>Índice</Eyebrow>
        <Title>O que está neste livro.</Title>
        <ol
          className="mt-auto grid grid-cols-3"
          style={{ gap: `${px(28)} ${px(48)}`, marginBottom: px(80) }}
        >
          {[
            "Manifesto",
            "Nome",
            "Slogan e mote",
            "Símbolo",
            "Conceito",
            "Variações",
            "Usos incorretos",
            "Cor",
            "Tipografia",
            "Interface",
            "Movimento",
            "Voz",
            "Aplicações",
          ].map((item, index) => (
            <li
              key={item}
              className="flex items-baseline border-t border-[#242a37]"
              style={{ gap: px(24), paddingTop: px(20) }}
            >
              <span
                className="font-mono text-[#d1fe49]"
                style={{ fontSize: px(18) }}
              >
                {String(index + 3).padStart(2, "0")}
              </span>
              <span
                className="font-semibold"
                style={{ fontSize: px(36), letterSpacing: "-0.03em" }}
              >
                {item}
              </span>
            </li>
          ))}
        </ol>
      </Slide>

      {/* 03 — Manifesto */}
      <Slide n={3} section="Manifesto">
        <Grid />
        <div className="relative">
          <Eyebrow>03 — Manifesto</Eyebrow>
        </div>
        <p
          className="relative mt-auto font-semibold"
          style={{
            fontSize: px(78),
            lineHeight: 1.04,
            letterSpacing: "-0.045em",
            marginBottom: px(90),
            maxWidth: px(1560),
          }}
        >
          Gerir casas é gerir um portfólio.{" "}
          <span className="text-[#838b9b]">
            Ocupação, preço, canais, risco. Merecia as ferramentas de uma mesa
            de trading: dados ao segundo, decisões num clique, nada a esconder.
          </span>{" "}
          <span className="text-[#d1fe49]">
            Para que cada noite renda o que vale.
          </span>
        </p>
      </Slide>

      {/* 04 — Nome */}
      <Slide n={4} section="Nome">
        <Eyebrow>04 — Nome</Eyebrow>
        <div className="flex items-end justify-between">
          <h2
            className="font-mono font-medium"
            style={{
              fontSize: px(220),
              letterSpacing: "-0.06em",
              lineHeight: 1,
              marginTop: px(40),
            }}
          >
            nocti<span className="text-[#838b9b]">·</span>
            <span className="text-[#d1fe49]">va</span>
          </h2>
          <p
            className="text-right font-mono text-[#838b9b]"
            style={{ fontSize: px(22), lineHeight: 1.7, marginBottom: px(30) }}
          >
            7 letras · 3 sílabas
            <br />
            /nɔkˈti.vɐ/
          </p>
        </div>
        <div
          className="mt-auto grid grid-cols-3"
          style={{ gap: px(28), marginBottom: px(80) }}
        >
          {[
            {
              k: "nox, noctis",
              v: "Do latim, noite. A unidade do negócio: cada noite vendida é receita, cada noite do hóspede é a experiência.",
            },
            {
              k: "-iva",
              v: "De ativa e viva. Uma plataforma que trabalha enquanto dormes: sincroniza canais, cobra, envia e-mails, avisa.",
            },
            {
              k: "Universal",
              v: "Lê-se igual em português, inglês, espanhol e francês. Curto, sem hífen, fácil de soletrar ao telefone.",
            },
          ].map((item) => (
            <Panel key={item.k}>
              <Eyebrow>{item.k}</Eyebrow>
              <Body size={24}>{item.v}</Body>
            </Panel>
          ))}
        </div>
      </Slide>

      {/* 05 — Slogan e mote */}
      <Slide n={5} section="Slogan e mote" tone="signal">
        <Eyebrow className="text-[#0a0d06]">05 — Slogan e mote</Eyebrow>
        <h2
          className="mt-auto font-semibold"
          style={{
            fontSize: px(260),
            lineHeight: 0.86,
            letterSpacing: "-0.07em",
          }}
        >
          Cada noite
          <br />
          conta.
        </h2>
        <div
          className="flex items-end justify-between border-t border-[#0a0d06]/25"
          style={{
            marginTop: px(60),
            paddingTop: px(36),
            marginBottom: px(70),
          }}
        >
          <div>
            <Eyebrow className="text-[#0a0d06]/60">Mote</Eyebrow>
            <p
              className="font-semibold"
              style={{
                fontSize: px(52),
                letterSpacing: "-0.04em",
                marginTop: px(12),
              }}
            >
              O terminal do alojamento local.
            </p>
          </div>
          <p
            className="text-right font-mono opacity-60"
            style={{ fontSize: px(20), lineHeight: 1.7 }}
          >
            EN · Every night counts.
            <br />
            EN · The terminal for short-term rentals.
          </p>
        </div>
      </Slide>

      {/* 06 — Símbolo */}
      <Slide n={6} section="Símbolo">
        <Grid />
        <Eyebrow>06 — Símbolo</Eyebrow>
        <div className="relative flex flex-1 items-center justify-center">
          <div className="relative">
            <BrandMark size={560} />
            <span
              className="absolute border border-dashed border-[#d1fe49]/40"
              style={{ inset: px(-40), borderRadius: px(40) }}
            />
          </div>
          <ul
            className="absolute right-0 top-1/2 -translate-y-1/2 font-mono text-[#838b9b]"
            style={{ fontSize: px(20), lineHeight: 2.2 }}
          >
            <li>Grelha 32 × 32</li>
            <li>Raio do canto 9</li>
            <li>Traço 2,6 · pontas redondas</li>
            <li>Estrela ⌀ 4,2</li>
            <li className="text-[#d1fe49]">Proteção = altura da estrela</li>
          </ul>
        </div>
      </Slide>

      {/* 07 — Conceito */}
      <Slide n={7} section="Conceito">
        <Eyebrow>07 — Conceito</Eyebrow>
        <Title>Um traço, uma estrela.</Title>
        <div
          className="mt-auto grid grid-cols-3"
          style={{ gap: px(28), marginBottom: px(80) }}
        >
          {[
            {
              t: "N de noite",
              d: "O N desenha-se num só traço contínuo, sem levantar a caneta. Simples o suficiente para 16 px.",
              path: "M9.5 22.5V9.5L22.5 22.5",
              star: false,
            },
            {
              t: "Curva ascendente",
              d: "O último segmento sobe, como a linha de receita num gráfico. Crescimento, não decoração.",
              path: "M9.5 22.5V9.5L22.5 22.5V11.5",
              star: false,
            },
            {
              t: "A noite vendida",
              d: "No topo, uma estrela em Sinal: cada noite reservada. O único ponto de cor do símbolo.",
              path: "M9.5 22.5V9.5L22.5 22.5V11.5",
              star: true,
            },
          ].map((step, index) => (
            <Panel key={step.t}>
              <svg
                viewBox="0 0 32 32"
                fill="none"
                style={{ width: px(140), height: px(140) }}
              >
                <rect
                  x="0.5"
                  y="0.5"
                  width="31"
                  height="31"
                  rx="9"
                  fill="#090b10"
                  stroke="#242a37"
                />
                <path
                  d={step.path}
                  stroke="#eef1f6"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {step.star && (
                  <circle cx="22.5" cy="7.6" r="2.1" fill="#d1fe49" />
                )}
              </svg>
              <p
                className="font-mono text-[#d1fe49]"
                style={{ fontSize: px(18), marginTop: px(36) }}
              >
                0{index + 1}
              </p>
              <p
                className="font-semibold"
                style={{
                  fontSize: px(40),
                  letterSpacing: "-0.035em",
                  marginTop: px(8),
                }}
              >
                {step.t}
              </p>
              <Body size={22}>{step.d}</Body>
            </Panel>
          ))}
        </div>
      </Slide>

      {/* 08 — Variações */}
      <Slide n={8} section="Variações">
        <Eyebrow>08 — Variações</Eyebrow>
        <Title size={96}>Três fundos, uma assinatura.</Title>
        <div className="mt-auto grid grid-cols-3" style={{ gap: px(28) }}>
          {[
            {
              label: "Principal · Noite",
              bg: "#10131a",
              ink: "#eef1f6",
              vars: {},
            },
            {
              label: "Invertido · Névoa",
              bg: "#eef1f6",
              ink: "#090b10",
              vars: {
                "--nx-mark-bg": "#090b10",
                "--nx-mark-rim": "transparent",
              },
            },
            {
              label: "Campanha · Sinal",
              bg: "#d1fe49",
              ink: "#0a0d06",
              vars: {
                "--nx-mark-bg": "#0a0d06",
                "--nx-mark-rim": "transparent",
              },
            },
          ].map((variant) => (
            <div key={variant.label}>
              <div
                className="grid place-items-center border border-[#242a37]"
                style={
                  {
                    background: variant.bg,
                    height: px(330),
                    borderRadius: px(24),
                    ...variant.vars,
                  } as React.CSSProperties
                }
              >
                <span style={{ color: variant.ink }}>
                  <BrandLogo size={84} />
                </span>
              </div>
              <p
                className="font-mono uppercase text-[#838b9b]"
                style={{
                  fontSize: px(16),
                  letterSpacing: "0.16em",
                  marginTop: px(16),
                }}
              >
                {variant.label}
              </p>
            </div>
          ))}
        </div>
        <Panel
          className="flex items-end"
          style={{ marginTop: px(28), marginBottom: px(70), gap: px(56) }}
        >
          {[128, 80, 48, 32, 16].map((size) => (
            <div
              key={size}
              className="flex flex-col items-center"
              style={{ gap: px(14) }}
            >
              <BrandMark size={size} />
              <span
                className="font-mono text-[#838b9b]"
                style={{ fontSize: px(16) }}
              >
                {size}px
              </span>
            </div>
          ))}
          <p
            className="ml-auto text-[#a9b0bd]"
            style={{ fontSize: px(22), maxWidth: px(560), lineHeight: 1.5 }}
          >
            Tamanho mínimo do símbolo: 16 px. Abaixo disso usa-se apenas a
            estrela em Sinal.
          </p>
        </Panel>
      </Slide>

      {/* 09 — Usos incorretos */}
      <Slide n={9} section="Usos incorretos">
        <Eyebrow>09 — Usos incorretos</Eyebrow>
        <Title size={96}>O que nunca fazemos.</Title>
        <div
          className="mt-auto grid grid-cols-4"
          style={{ gap: px(28), marginBottom: px(80) }}
        >
          {[
            { t: "Rodar", style: { transform: "rotate(-18deg)" } },
            { t: "Esticar", style: { transform: "scaleX(1.5)" } },
            {
              t: "Recolorir a estrela",
              style: {},
              vars: { "--nx-mark-accent": "#ff5d6e" },
            },
            {
              t: "Sombras e efeitos",
              style: { filter: "drop-shadow(12px 12px 0 #8f8cff) blur(0.6px)" },
            },
          ].map((item) => (
            <div key={item.t}>
              <div
                className="relative grid place-items-center overflow-hidden border border-[#242a37] bg-[#10131a]"
                style={
                  {
                    height: px(380),
                    borderRadius: px(24),
                    ...(item.vars ?? {}),
                  } as React.CSSProperties
                }
              >
                <div style={item.style}>
                  <BrandMark size={170} />
                </div>
                <svg
                  aria-hidden
                  className="absolute inset-0 h-full w-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <line
                    x1="8"
                    y1="8"
                    x2="92"
                    y2="92"
                    stroke="#ff5d6e"
                    strokeWidth="0.6"
                  />
                </svg>
              </div>
              <p
                className="flex items-center font-semibold"
                style={{ fontSize: px(28), marginTop: px(20), gap: px(12) }}
              >
                <span className="text-[#ff5d6e]">✕</span>
                {item.t}
              </p>
            </div>
          ))}
        </div>
      </Slide>

      {/* 10 — Cor */}
      <Slide n={10} section="Cor">
        <Eyebrow>10 — Cor</Eyebrow>
        <Title size={96}>Noite e sinal.</Title>
        <Body className="text-[#a9b0bd]" size={24}>
          Fundos profundos para os dados respirarem. Uma só cor de sinal para
          tudo o que é ação — se brilha, clica-se.
        </Body>
        <div
          className="mt-auto grid grid-cols-8 grid-rows-2"
          style={{ gap: px(16), marginBottom: px(80), height: px(500) }}
        >
          {COLORS.map((color) => (
            <div
              key={color.name}
              className={`flex flex-col justify-between border border-white/5 ${"big" in color ? "col-span-2 row-span-2" : "wide" in color ? "col-span-2" : ""}`}
              style={{
                background: color.hex,
                color: color.ink,
                borderRadius: px(20),
                padding: px(24),
              }}
            >
              <p
                className="font-semibold"
                style={{
                  fontSize: px("big" in color ? 44 : 26),
                  letterSpacing: "-0.03em",
                }}
              >
                {color.name}
              </p>
              <div
                className="font-mono opacity-80"
                style={{ fontSize: px(15), lineHeight: 1.6 }}
              >
                <p>{color.hex}</p>
                <p>{color.role}</p>
              </div>
            </div>
          ))}
        </div>
      </Slide>

      {/* 11 — Tipografia */}
      <Slide n={11} section="Tipografia">
        <Eyebrow>11 — Tipografia</Eyebrow>
        <div
          className="mt-auto grid grid-cols-[1.4fr_1fr]"
          style={{ gap: px(28), marginBottom: px(80) }}
        >
          <Panel>
            <Eyebrow className="text-[#838b9b]">Geist · Semibold · −5%</Eyebrow>
            <p
              className="font-semibold"
              style={{
                fontSize: px(260),
                lineHeight: 0.9,
                letterSpacing: "-0.06em",
                marginTop: px(30),
              }}
            >
              Aa
            </p>
            <p
              className="font-semibold"
              style={{
                fontSize: px(46),
                letterSpacing: "-0.04em",
                marginTop: px(24),
              }}
            >
              Reservas, hóspedes e receita.
            </p>
            <Body size={22}>
              Títulos em Semibold com tracking negativo. Corpo em Regular a 14
              px na interface. Uma só família para tudo o que se lê.
            </Body>
          </Panel>
          <Panel>
            <Eyebrow className="text-[#838b9b]">Geist Mono · dados</Eyebrow>
            <div
              className="font-mono"
              style={{ fontSize: px(30), marginTop: px(36) }}
            >
              {[
                ["ADR", "€ 128,40", ""],
                ["OCUPAÇÃO", "▲ 84,2%", "text-[#3ee09a]"],
                ["REVPAR", "€ 108,11", ""],
                ["CANCEL.", "▼ 2,1%", "text-[#ff5d6e]"],
                ["CHECK-IN", "15:00", ""],
              ].map(([k, v, c]) => (
                <p
                  key={k}
                  className="flex justify-between border-b border-[#242a37]"
                  style={{ padding: `${px(16)} 0` }}
                >
                  <span className="text-[#838b9b]">{k}</span>
                  <span className={c}>{v}</span>
                </p>
              ))}
            </div>
            <Body size={20}>
              Números tabulares que não dançam quando mudam.
            </Body>
          </Panel>
        </div>
      </Slide>

      {/* 12 — Interface */}
      <Slide n={12} section="Interface">
        <Eyebrow>12 — Interface</Eyebrow>
        <Title size={96}>Mesa de operações.</Title>
        <div className="mt-auto grid grid-cols-4" style={{ gap: px(20) }}>
          {[
            ["Receita", "€ 48 210", "▲ 12,4%"],
            ["Ocupação", "84,2%", "▲ 3,1 p.p."],
            ["Reservas", "312", "▼ 1,8%"],
            ["RevPAR", "€ 108", "▲ 9,6%"],
          ].map(([label, value, delta]) => (
            <Panel key={label} style={{ padding: px(32) }}>
              <p
                className="font-mono uppercase text-[#838b9b]"
                style={{ fontSize: px(14), letterSpacing: "0.16em" }}
              >
                {label}
              </p>
              <p
                className="font-semibold"
                style={{
                  fontSize: px(60),
                  letterSpacing: "-0.045em",
                  marginTop: px(20),
                }}
              >
                {value}
              </p>
              <p
                className={`font-mono ${delta.startsWith("▼") ? "text-[#ff5d6e]" : "text-[#3ee09a]"}`}
                style={{ fontSize: px(18), marginTop: px(14) }}
              >
                {delta}
              </p>
            </Panel>
          ))}
        </div>
        <Panel
          style={{ marginTop: px(20), marginBottom: px(70), padding: px(32) }}
        >
          <div
            className="flex justify-between font-mono uppercase text-[#838b9b]"
            style={{ fontSize: px(14), letterSpacing: "0.16em" }}
          >
            <span>Receita · últimos 12 meses</span>
            <span>Valores ilustrativos</span>
          </div>
          <svg
            viewBox="0 0 600 120"
            preserveAspectRatio="none"
            style={{ width: "100%", height: px(230), marginTop: px(20) }}
          >
            <defs>
              <linearGradient id="deck-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#d1fe49" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#d1fe49" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[30, 60, 90].map((y) => (
              <line
                key={y}
                x1="0"
                x2="600"
                y1={y}
                y2={y}
                stroke="#242a37"
                strokeDasharray="3 5"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path
              d="M0 100 L50 90 L100 95 L150 75 L200 80 L250 62 L300 67 L350 48 L400 53 L450 34 L500 39 L550 22 L600 15 L600 120 L0 120 Z"
              fill="url(#deck-area)"
            />
            <path
              d="M0 100 L50 90 L100 95 L150 75 L200 80 L250 62 L300 67 L350 48 L400 53 L450 34 L500 39 L550 22 L600 15"
              fill="none"
              stroke="#d1fe49"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M0 108 L100 101 L200 94 L300 86 L400 78 L500 70 L600 62"
              fill="none"
              stroke="#8f8cff"
              strokeWidth="1.5"
              strokeDasharray="5 5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </Panel>
      </Slide>

      {/* 13 — Movimento */}
      <Slide n={13} section="Movimento">
        <Eyebrow>13 — Movimento</Eyebrow>
        <Title size={96}>Suave, nunca lento.</Title>
        <Body size={24}>
          A animação explica o que mudou. Tudo respeita a preferência de
          movimento reduzido do sistema.
        </Body>
        <div
          className="mt-auto grid grid-cols-4"
          style={{ gap: px(20), marginBottom: px(80) }}
        >
          {[
            [
              "Entrada",
              "620 ms",
              "Cada página sobe 10 px e acende. Blocos em cascata de 50 ms.",
            ],
            [
              "Pulso",
              "2,2 s · loop",
              "O ponto vivo confirma que o sistema está ligado.",
            ],
            [
              "Aresta de luz",
              "260 ms",
              "Cartões elevam-se 2 px; uma linha de Sinal percorre o topo.",
            ],
            [
              "Traço",
              "1,3 s · uma vez",
              "O símbolo desenha-se e a estrela acende no fim.",
            ],
          ].map(([name, spec, text]) => (
            <Panel key={name}>
              <svg
                viewBox="0 0 200 60"
                style={{ width: "100%", height: px(90) }}
                aria-hidden
              >
                <path
                  d="M0 55 C 70 55, 70 5, 200 5"
                  fill="none"
                  stroke="#d1fe49"
                  strokeWidth="2"
                />
                <line x1="0" x2="200" y1="55" y2="55" stroke="#242a37" />
              </svg>
              <p
                className="font-semibold"
                style={{
                  fontSize: px(36),
                  letterSpacing: "-0.03em",
                  marginTop: px(24),
                }}
              >
                {name}
              </p>
              <p
                className="font-mono text-[#d1fe49]"
                style={{ fontSize: px(16), marginTop: px(6) }}
              >
                {spec} · ease-out-expo
              </p>
              <Body size={20}>{text}</Body>
            </Panel>
          ))}
        </div>
      </Slide>

      {/* 14 — Voz */}
      <Slide n={14} section="Voz">
        <Eyebrow>14 — Voz</Eyebrow>
        <Title size={96}>Como falamos.</Title>
        <div className="mt-auto grid grid-cols-3" style={{ gap: px(20) }}>
          {[
            [
              "Preciso",
              "Números primeiro, adjetivos depois. “3 check-ins hoje”, não “um dia movimentado”.",
            ],
            [
              "Calmo",
              "Avisamos só o que pede ação — e dizemos qual. Sem pontos de exclamação.",
            ],
            [
              "Confiante",
              "Frases curtas, imperativo, tratamento por tu. Zero jargão técnico.",
            ],
          ].map(([trait, text]) => (
            <Panel key={trait}>
              <p
                className="font-semibold"
                style={{ fontSize: px(52), letterSpacing: "-0.04em" }}
              >
                {trait}
              </p>
              <Body size={22}>{text}</Body>
            </Panel>
          ))}
        </div>
        <div
          className="grid grid-cols-2"
          style={{ gap: px(20), marginTop: px(20), marginBottom: px(70) }}
        >
          <Panel>
            <Eyebrow className="text-[#3ee09a]">Sim</Eyebrow>
            <p
              style={{
                fontSize: px(34),
                marginTop: px(16),
                letterSpacing: "-0.02em",
              }}
            >
              “2 reservas por pagar. Envia o link agora.”
            </p>
          </Panel>
          <Panel>
            <Eyebrow className="text-[#ff5d6e]">Não</Eyebrow>
            <p
              className="text-[#838b9b]"
              style={{
                fontSize: px(34),
                marginTop: px(16),
                letterSpacing: "-0.02em",
              }}
            >
              “Atenção! Foram detetadas inconsistências nos pagamentos.”
            </p>
          </Panel>
        </div>
      </Slide>

      {/* 15 — Aplicações */}
      <Slide n={15} section="Aplicações">
        <Eyebrow>15 — Aplicações</Eyebrow>
        <Title size={96}>A marca no mundo.</Title>
        <div
          className="mt-auto grid grid-cols-[1fr_1.3fr_1fr]"
          style={{ gap: px(28), marginBottom: px(80) }}
        >
          {/* Ícone de app */}
          <Panel
            className="flex flex-col items-center justify-center"
            style={{ gap: px(36) }}
          >
            <div className="flex items-end" style={{ gap: px(28) }}>
              <BrandMark size={150} />
              <BrandMark size={96} />
              <BrandMark size={56} />
            </div>
            <p
              className="font-mono uppercase text-[#838b9b]"
              style={{ fontSize: px(15), letterSpacing: "0.16em" }}
            >
              Ícone de app · favicon
            </p>
          </Panel>
          {/* Cartão de visita */}
          <div className="flex flex-col" style={{ gap: px(20) }}>
            <div
              className="relative flex flex-col justify-between overflow-hidden border border-[#242a37] bg-[#10131a]"
              style={{
                aspectRatio: "85 / 55",
                borderRadius: px(18),
                padding: px(40),
              }}
            >
              <div
                aria-hidden
                className="absolute rounded-full"
                style={{
                  right: px(-120),
                  top: px(-120),
                  width: px(420),
                  height: px(420),
                  background:
                    "radial-gradient(circle, rgba(143,140,255,0.3), transparent 65%)",
                }}
              />
              <BrandLogo
                size={46}
                wordClassName="text-[#eef1f6]"
                className="relative"
              />
              <div className="relative">
                <p
                  className="font-semibold"
                  style={{ fontSize: px(30), letterSpacing: "-0.03em" }}
                >
                  Gestão de alojamentos
                </p>
                <p
                  className="font-mono text-[#838b9b]"
                  style={{ fontSize: px(16), marginTop: px(8) }}
                >
                  Cada noite conta.
                </p>
              </div>
            </div>
            <div
              className="flex items-center justify-center bg-[#d1fe49] text-[#0a0d06]"
              style={{ height: px(110), borderRadius: px(18) }}
            >
              <p
                className="font-semibold"
                style={{ fontSize: px(40), letterSpacing: "-0.04em" }}
              >
                Cada noite conta.
              </p>
            </div>
          </div>
          {/* Avatar social */}
          <Panel
            className="flex flex-col items-center justify-center"
            style={{ gap: px(36) }}
          >
            <div
              className="grid place-items-center rounded-full bg-[#d1fe49]"
              style={
                {
                  width: px(230),
                  height: px(230),
                  "--nx-mark-bg": "#0a0d06",
                  "--nx-mark-rim": "transparent",
                } as React.CSSProperties
              }
            >
              <BrandMark size={130} />
            </div>
            <p
              className="font-mono uppercase text-[#838b9b]"
              style={{ fontSize: px(15), letterSpacing: "0.16em" }}
            >
              Avatar · redes sociais
            </p>
          </Panel>
        </div>
      </Slide>

      {/* 16 — Fecho */}
      <Slide n={16}>
        <Grid />
        <div
          aria-hidden
          className="absolute left-1/2 top-1/2 rounded-full"
          style={{
            width: px(1200),
            height: px(1200),
            transform: "translate(-50%, -50%)",
            background:
              "radial-gradient(circle, rgba(209,254,73,0.14), transparent 60%)",
          }}
        />
        <div className="relative flex flex-1 flex-col items-center justify-center text-center">
          <BrandMark size={200} />
          <p
            className="font-semibold"
            style={{
              fontSize: px(150),
              letterSpacing: "-0.065em",
              lineHeight: 0.9,
              marginTop: px(70),
            }}
          >
            Cada noite <span className="text-[#d1fe49]">conta.</span>
          </p>
          <p
            className="font-mono uppercase text-[#838b9b]"
            style={{
              fontSize: px(20),
              letterSpacing: "0.2em",
              marginTop: px(44),
            }}
          >
            {BRAND.motto}
          </p>
        </div>
      </Slide>
    </div>
  );
}
