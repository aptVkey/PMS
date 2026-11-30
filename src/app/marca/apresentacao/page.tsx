import type { Metadata } from "next";
import {
  BrandLogo,
  BrandMark,
  MARK_ARCH,
  MARK_DOT,
  MARK_STEM,
} from "@/components/brand/logo";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Apresentação da marca",
  description: `Apresentação da marca ${BRAND.name} em formato 16:9 (também exportada em PDF).`,
};

// Medidas pensadas para um diapositivo de 1920 px de largura e escaladas com
// unidades de container: o mesmo layout serve o ecrã e o PDF (1920 × 1080).
const px = (value: number) => `calc(${value} * 100cqw / 1920)`;

const TOTAL = 16;

const PAPER = "#faf7f2";
const LINEN = "#f1ebe2";
const CLAY = "#ddd2c2";
const INK = "#1d1a16";
const MUTED = "#6f675c";
const TERRACOTTA = "#a3462a";
const EMBER = "#e07a52";

const COLORS = [
  { name: "Papel", hex: "#FAF7F2", role: "Fundo", ink: INK, big: true },
  {
    name: "Terracota",
    hex: "#A3462A",
    role: "Marca · ação",
    ink: PAPER,
    big: true,
  },
  { name: "Tinta", hex: "#1D1A16", role: "Texto", ink: PAPER, wide: true },
  { name: "Linho", hex: "#F1EBE2", role: "Superfícies", ink: INK },
  { name: "Areia", hex: "#E8DFD2", role: "Painéis", ink: INK },
  { name: "Ocre", hex: "#C07A26", role: "Destaque", ink: PAPER },
  { name: "Ardósia", hex: "#4F6A86", role: "Dados", ink: PAPER },
  { name: "Folha", hex: "#2F7A3A", role: "Sucesso", ink: PAPER },
  { name: "Brasa", hex: "#B3261E", role: "Erro", ink: PAPER },
];

type Tone = "paper" | "ink" | "terracotta";

const TONES: Record<Tone, { bg: string; fg: string; muted: string }> = {
  paper: { bg: PAPER, fg: INK, muted: MUTED },
  ink: { bg: INK, fg: PAPER, muted: "#a89f92" },
  terracotta: { bg: TERRACOTTA, fg: PAPER, muted: "#f0cdbf" },
};

function Slide({
  n,
  section,
  children,
  className = "",
  tone = "paper",
}: {
  n: number;
  section?: string;
  children: React.ReactNode;
  className?: string;
  tone?: Tone;
}) {
  const colors = TONES[tone];
  return (
    <section
      className="nx-slide"
      style={{ background: colors.bg, color: colors.fg }}
    >
      <div
        className={`relative flex h-full w-full flex-col ${className}`}
        style={{ padding: `${px(96)} ${px(120)}` }}
      >
        {children}
        <footer
          className="absolute inset-x-0 bottom-0 flex items-center justify-between font-mono uppercase"
          style={{
            padding: `0 ${px(120)} ${px(56)}`,
            fontSize: px(15),
            letterSpacing: "0.18em",
            color: colors.muted,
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
  color = TERRACOTTA,
}: {
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <p
      className="font-mono uppercase"
      style={{ fontSize: px(18), letterSpacing: "0.2em", color }}
    >
      {children}
    </p>
  );
}

function Title({
  children,
  size = 120,
}: {
  children: React.ReactNode;
  size?: number;
}) {
  return (
    <h2
      className="font-serif font-normal"
      style={{
        fontSize: px(size),
        lineHeight: 0.95,
        letterSpacing: "-0.015em",
        marginTop: px(28),
      }}
    >
      {children}
    </h2>
  );
}

function Body({
  children,
  color = MUTED,
  size = 26,
}: {
  children: React.ReactNode;
  color?: string;
  size?: number;
}) {
  return (
    <p
      style={{
        fontSize: px(size),
        lineHeight: 1.5,
        marginTop: px(28),
        color,
      }}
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
      className={`border ${className}`}
      style={{
        background: LINEN,
        borderColor: CLAY,
        borderRadius: px(24),
        padding: px(40),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function Grid({ color = "rgba(29,26,22,0.05)" }: { color?: string }) {
  return (
    <div
      aria-hidden
      className="absolute inset-0"
      style={{
        backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
        backgroundSize: `${px(80)} ${px(80)}`,
        maskImage:
          "radial-gradient(ellipse 80% 70% at 50% 30%, #000 30%, transparent 80%)",
      }}
    />
  );
}

function Glow({
  style,
  color = "rgba(192,122,38,0.22)",
}: {
  style: React.CSSProperties;
  color?: string;
}) {
  return (
    <div
      aria-hidden
      className="absolute rounded-full"
      style={{
        background: `radial-gradient(circle, ${color}, transparent 62%)`,
        ...style,
      }}
    />
  );
}

// Variáveis do símbolo para fundos claros/terracota.
const MARK_ON_DARK_BG = {
  "--nx-mark-bg": PAPER,
  "--nx-mark-ink": INK,
  "--nx-mark-accent": TERRACOTTA,
} as React.CSSProperties;

export default function BrandPresentation() {
  return (
    <div className="nx-deck">
      {/* 01 — Capa */}
      <Slide n={1} tone="ink">
        <Grid color="rgba(250,247,242,0.04)" />
        <Glow
          style={{
            right: px(-200),
            top: px(-160),
            width: px(1100),
            height: px(1100),
          }}
          color="rgba(224,122,82,0.22)"
        />
        <div className="relative flex items-center justify-between">
          <span style={MARK_ON_DARK_BG}>
            <BrandLogo
              size={48}
              wordClassName="text-[#faf7f2] [&>span]:!text-[#e07a52]"
            />
          </span>
          <Eyebrow color="#a89f92">Brand book · v2.0 · 2026</Eyebrow>
        </div>
        <div className="relative mt-auto" style={{ marginBottom: px(80) }}>
          <Eyebrow color={EMBER}>PMS · CRM · Reservas diretas</Eyebrow>
          <h1
            className="font-serif font-normal"
            style={{
              fontSize: px(400),
              lineHeight: 0.8,
              letterSpacing: "-0.03em",
              marginTop: px(36),
            }}
          >
            idlora<span style={{ color: EMBER }}>.</span>
          </h1>
          <p
            className="font-serif"
            style={{ fontSize: px(96), marginTop: px(40), lineHeight: 1 }}
          >
            Fica mais <em style={{ color: EMBER }}>um pouco.</em>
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
              className="flex items-baseline border-t"
              style={{ gap: px(24), paddingTop: px(20), borderColor: CLAY }}
            >
              <span
                className="font-mono"
                style={{ fontSize: px(18), color: TERRACOTTA }}
              >
                {String(index + 3).padStart(2, "0")}
              </span>
              <span className="font-serif" style={{ fontSize: px(44) }}>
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
          className="relative mt-auto font-serif"
          style={{
            fontSize: px(84),
            lineHeight: 1.04,
            letterSpacing: "-0.01em",
            marginBottom: px(90),
            maxWidth: px(1600),
          }}
        >
          Uma boa estadia não se mede em noites vendidas.{" "}
          <span style={{ color: MUTED }}>
            Mede-se no momento em que o hóspede pensa «podíamos ficar mais um
            dia». A Idlora trata de reservas, canais, pagamentos e check-in
            sozinha —
          </span>{" "}
          <em style={{ color: TERRACOTTA }}>
            para que quem gere tenha tempo para receber.
          </em>
        </p>
      </Slide>

      {/* 04 — Nome */}
      <Slide n={4} section="Nome">
        <Eyebrow>04 — Nome</Eyebrow>
        <div className="flex items-end justify-between">
          <h2
            className="font-serif font-normal"
            style={{
              fontSize: px(260),
              lineHeight: 1,
              marginTop: px(30),
            }}
          >
            idl<span style={{ color: MUTED }}>·</span>
            <span style={{ color: TERRACOTTA }}>ora</span>
          </h2>
          <p
            className="text-right font-mono"
            style={{
              fontSize: px(22),
              lineHeight: 1.7,
              marginBottom: px(40),
              color: MUTED,
            }}
          >
            6 letras · 3 sílabas
            <br />
            i-DLÓ-ra · idlora.com
          </p>
        </div>
        <div
          className="mt-auto grid grid-cols-3"
          style={{ gap: px(28), marginBottom: px(80) }}
        >
          {[
            {
              k: "idle",
              v: "Do inglês: em descanso, sem nada para fazer. É a promessa da estadia — aqui o tempo abranda.",
            },
            {
              k: "-ora",
              v: "De “hora” e “agora”: a hora de parar. Por trás, uma plataforma que trabalha sozinha para que isso aconteça.",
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
      <Slide n={5} section="Slogan e mote" tone="terracotta">
        <Eyebrow color={PAPER}>05 — Slogan e mote</Eyebrow>
        <h2
          className="mt-auto font-serif font-normal"
          style={{ fontSize: px(280), lineHeight: 0.86 }}
        >
          Fica mais
          <br />
          <em>um pouco.</em>
        </h2>
        <div
          className="flex items-end justify-between border-t"
          style={{
            marginTop: px(60),
            paddingTop: px(36),
            marginBottom: px(70),
            borderColor: "rgba(250,247,242,0.3)",
          }}
        >
          <div>
            <Eyebrow color="#f0cdbf">Mote</Eyebrow>
            <p
              className="font-serif"
              style={{ fontSize: px(64), marginTop: px(12), lineHeight: 1 }}
            >
              {BRAND.motto}
            </p>
          </div>
          <p
            className="text-right font-mono"
            style={{ fontSize: px(20), lineHeight: 1.7, color: "#f0cdbf" }}
          >
            EN · {BRAND.sloganEn}
            <br />
            EN · {BRAND.mottoEn}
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
              className="absolute border border-dashed"
              style={{
                inset: px(-40),
                borderRadius: px(40),
                borderColor: "rgba(163,70,42,0.45)",
              }}
            />
          </div>
          <ul
            className="absolute right-0 top-1/2 -translate-y-1/2 font-mono"
            style={{ fontSize: px(20), lineHeight: 2.2, color: MUTED }}
          >
            <li>Grelha 32 × 32</li>
            <li>Raio do canto 9</li>
            <li>Traço 2,4 · pontas redondas</li>
            <li>Arco ⌀ 12 · luz ⌀ 3,9</li>
            <li style={{ color: TERRACOTTA }}>Proteção = diâmetro da luz</li>
          </ul>
        </div>
      </Slide>

      {/* 07 — Conceito */}
      <Slide n={7} section="Conceito">
        <Eyebrow>07 — Conceito</Eyebrow>
        <Title>Uma porta, uma luz.</Title>
        <div
          className="mt-auto grid grid-cols-3"
          style={{ gap: px(28), marginBottom: px(80) }}
        >
          {[
            {
              t: "A casa",
              d: "Uma porta em arco, desenhada num só traço. A forma mais antiga de dizer “entra”. Simples o suficiente para 16 px.",
              stem: false,
              dot: false,
            },
            {
              t: "O hóspede",
              d: "Lá dentro, um i minúsculo: a inicial da marca e a pessoa que chega. Pequeno, humano, sem pressa.",
              stem: true,
              dot: false,
            },
            {
              t: "A luz acesa",
              d: "O ponto do i, em terracota, é a luz que deixamos acesa à espera. O único ponto de cor do símbolo.",
              stem: true,
              dot: true,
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
                  fill={INK}
                />
                <path
                  d={step.stem ? `${MARK_ARCH}${MARK_STEM}` : MARK_ARCH}
                  stroke={PAPER}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {step.dot && <circle {...MARK_DOT} fill={EMBER} />}
              </svg>
              <p
                className="font-mono"
                style={{
                  fontSize: px(18),
                  marginTop: px(36),
                  color: TERRACOTTA,
                }}
              >
                0{index + 1}
              </p>
              <p
                className="font-serif"
                style={{ fontSize: px(48), marginTop: px(8), lineHeight: 1 }}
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
              label: "Principal · Papel",
              bg: PAPER,
              word: "text-[#1d1a16]",
              vars: {},
            },
            {
              label: "Invertido · Tinta",
              bg: INK,
              word: "text-[#faf7f2] [&>span]:!text-[#e07a52]",
              vars: MARK_ON_DARK_BG,
            },
            {
              label: "Campanha · Terracota",
              bg: TERRACOTTA,
              word: "text-[#faf7f2] [&>span]:!text-[#faf7f2]",
              vars: MARK_ON_DARK_BG,
            },
          ].map((variant) => (
            <div key={variant.label}>
              <div
                className="grid place-items-center border"
                style={
                  {
                    background: variant.bg,
                    borderColor: CLAY,
                    height: px(330),
                    borderRadius: px(24),
                    ...variant.vars,
                  } as React.CSSProperties
                }
              >
                <BrandLogo size={84} wordClassName={variant.word} />
              </div>
              <p
                className="font-mono uppercase"
                style={{
                  fontSize: px(16),
                  letterSpacing: "0.16em",
                  marginTop: px(16),
                  color: MUTED,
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
                className="font-mono"
                style={{ fontSize: px(16), color: MUTED }}
              >
                {size}px
              </span>
            </div>
          ))}
          <p
            className="ml-auto"
            style={{
              fontSize: px(22),
              maxWidth: px(560),
              lineHeight: 1.5,
              color: MUTED,
            }}
          >
            Tamanho mínimo do símbolo: 16 px. Abaixo disso usa-se apenas a luz
            em terracota.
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
              t: "Recolorir a luz",
              style: {},
              vars: { "--nx-mark-accent": "#4f6a86" },
            },
            {
              t: "Sombras e efeitos",
              style: {
                filter: "drop-shadow(12px 12px 0 #c07a26) blur(0.6px)",
              },
            },
          ].map((item) => (
            <div key={item.t}>
              <div
                className="relative grid place-items-center overflow-hidden border"
                style={
                  {
                    height: px(380),
                    borderRadius: px(24),
                    background: LINEN,
                    borderColor: CLAY,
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
                    stroke="#b3261e"
                    strokeWidth="0.6"
                  />
                </svg>
              </div>
              <p
                className="flex items-center font-serif"
                style={{ fontSize: px(34), marginTop: px(20), gap: px(12) }}
              >
                <span style={{ color: "#b3261e" }}>✕</span>
                {item.t}
              </p>
            </div>
          ))}
        </div>
      </Slide>

      {/* 10 — Cor */}
      <Slide n={10} section="Cor">
        <Eyebrow>10 — Cor</Eyebrow>
        <Title size={96}>Papel e terracota.</Title>
        <Body size={24}>
          Fundos de papel quente para os dados respirarem. Uma só cor de marca
          para tudo o que é ação — se é terracota, clica-se.
        </Body>
        <div
          className="mt-auto grid grid-cols-8 grid-rows-2"
          style={{ gap: px(16), marginBottom: px(80), height: px(480) }}
        >
          {COLORS.map((color) => (
            <div
              key={color.name}
              className={`flex flex-col justify-between border ${"big" in color ? "col-span-2 row-span-2" : "wide" in color ? "col-span-2" : ""}`}
              style={{
                background: color.hex,
                color: color.ink,
                borderColor: "rgba(29,26,22,0.1)",
                borderRadius: px(20),
                padding: px(24),
              }}
            >
              <p
                className="font-serif"
                style={{
                  fontSize: px("big" in color ? 56 : 32),
                  lineHeight: 1,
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
            <Eyebrow color={MUTED}>Instrument Serif · títulos</Eyebrow>
            <p
              className="font-serif"
              style={{ fontSize: px(280), lineHeight: 0.9, marginTop: px(30) }}
            >
              Aa <em style={{ color: TERRACOTTA }}>Aa</em>
            </p>
            <p
              className="font-serif"
              style={{ fontSize: px(56), marginTop: px(24), lineHeight: 1 }}
            >
              Fica mais <em style={{ color: TERRACOTTA }}>um pouco.</em>
            </p>
            <Body size={22}>
              Títulos e momentos de marca em Regular; o itálico em terracota
              marca a palavra que importa.
            </Body>
          </Panel>
          <Panel>
            <Eyebrow color={MUTED}>Inter Tight · interface e dados</Eyebrow>
            <div
              className="font-mono tabular-nums"
              style={{ fontSize: px(30), marginTop: px(36) }}
            >
              {[
                ["ADR", "€ 128,40", INK],
                ["OCUPAÇÃO", "▲ 84,2%", "#2f7a3a"],
                ["REVPAR", "€ 108,11", INK],
                ["CANCEL.", "▼ 2,1%", "#b3261e"],
                ["CHECK-IN", "16:00", INK],
              ].map(([k, v, c]) => (
                <p
                  key={k}
                  className="flex justify-between border-b"
                  style={{ padding: `${px(16)} 0`, borderColor: CLAY }}
                >
                  <span style={{ color: MUTED }}>{k}</span>
                  <span style={{ color: c }}>{v}</span>
                </p>
              ))}
            </div>
            <Body size={20}>
              Algarismos tabulares que não dançam quando mudam.
            </Body>
          </Panel>
        </div>
      </Slide>

      {/* 12 — Interface */}
      <Slide n={12} section="Interface">
        <Eyebrow>12 — Interface</Eyebrow>
        <Title size={96}>Calma à superfície.</Title>
        <div className="mt-auto grid grid-cols-4" style={{ gap: px(20) }}>
          {[
            ["Receita", "€ 48 210", "▲ 12,4%"],
            ["Ocupação", "84,2%", "▲ 3,1 p.p."],
            ["Reservas", "312", "▼ 1,8%"],
            ["RevPAR", "€ 108", "▲ 9,6%"],
          ].map(([label, value, delta]) => (
            <Panel key={label} style={{ padding: px(32), background: PAPER }}>
              <p
                className="font-mono uppercase"
                style={{
                  fontSize: px(14),
                  letterSpacing: "0.16em",
                  color: MUTED,
                }}
              >
                {label}
              </p>
              <p
                className="font-serif"
                style={{ fontSize: px(72), marginTop: px(16), lineHeight: 1 }}
              >
                {value}
              </p>
              <p
                className="font-mono"
                style={{
                  fontSize: px(18),
                  marginTop: px(14),
                  color: delta.startsWith("▼") ? "#b3261e" : "#2f7a3a",
                }}
              >
                {delta}
              </p>
            </Panel>
          ))}
        </div>
        <Panel
          style={{
            marginTop: px(20),
            marginBottom: px(70),
            padding: px(32),
            background: PAPER,
          }}
        >
          <div
            className="flex justify-between font-mono uppercase"
            style={{ fontSize: px(14), letterSpacing: "0.16em", color: MUTED }}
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
                <stop offset="0%" stopColor={TERRACOTTA} stopOpacity="0.22" />
                <stop offset="100%" stopColor={TERRACOTTA} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[30, 60, 90].map((y) => (
              <line
                key={y}
                x1="0"
                x2="600"
                y1={y}
                y2={y}
                stroke={CLAY}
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
              stroke={TERRACOTTA}
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M0 108 L100 101 L200 94 L300 86 L400 78 L500 70 L600 62"
              fill="none"
              stroke="#4f6a86"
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
              "Elevação",
              "260 ms",
              "Cartões elevam-se 2 px; uma linha de terracota percorre o topo.",
            ],
            [
              "Porta",
              "1,5 s · uma vez",
              "A porta desenha-se, o i entra e a luz acende no fim.",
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
                  stroke={TERRACOTTA}
                  strokeWidth="2"
                />
                <line x1="0" x2="200" y1="55" y2="55" stroke={CLAY} />
              </svg>
              <p
                className="font-serif"
                style={{ fontSize: px(44), marginTop: px(24), lineHeight: 1 }}
              >
                {name}
              </p>
              <p
                className="font-mono"
                style={{
                  fontSize: px(16),
                  marginTop: px(8),
                  color: TERRACOTTA,
                }}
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
              "Calmo",
              "Avisamos só o que pede ação — e dizemos qual. Sem pontos de exclamação.",
            ],
            [
              "Caloroso",
              "Falamos como um bom anfitrião: tratamento por tu, frases curtas, zero jargão.",
            ],
            [
              "Preciso",
              "Números primeiro, adjetivos depois. “3 check-ins hoje”, não “um dia movimentado”.",
            ],
          ].map(([trait, text]) => (
            <Panel key={trait}>
              <p
                className="font-serif"
                style={{ fontSize: px(64), lineHeight: 1 }}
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
            <Eyebrow color="#2f7a3a">Sim</Eyebrow>
            <p style={{ fontSize: px(34), marginTop: px(16) }}>
              “2 reservas por pagar. Envia o link agora.”
            </p>
          </Panel>
          <Panel>
            <Eyebrow color="#b3261e">Não</Eyebrow>
            <p style={{ fontSize: px(34), marginTop: px(16), color: MUTED }}>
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
              className="font-mono uppercase"
              style={{
                fontSize: px(15),
                letterSpacing: "0.16em",
                color: MUTED,
              }}
            >
              Ícone de app · favicon
            </p>
          </Panel>
          {/* Cartão de visita */}
          <div className="flex flex-col" style={{ gap: px(20) }}>
            <div
              className="relative flex flex-col justify-between overflow-hidden"
              style={
                {
                  aspectRatio: "85 / 55",
                  borderRadius: px(18),
                  padding: px(40),
                  background: INK,
                  color: PAPER,
                  ...MARK_ON_DARK_BG,
                } as React.CSSProperties
              }
            >
              <Glow
                style={{
                  right: px(-120),
                  top: px(-120),
                  width: px(420),
                  height: px(420),
                }}
                color="rgba(224,122,82,0.3)"
              />
              <BrandLogo
                size={46}
                wordClassName="text-[#faf7f2] [&>span]:!text-[#e07a52]"
                className="relative"
              />
              <div className="relative">
                <p className="font-serif" style={{ fontSize: px(36) }}>
                  Alojamento local, sem pressa.
                </p>
                <p
                  className="font-mono"
                  style={{
                    fontSize: px(16),
                    marginTop: px(8),
                    color: "#a89f92",
                  }}
                >
                  idlora.com
                </p>
              </div>
            </div>
            <div
              className="flex items-center justify-center"
              style={{
                height: px(110),
                borderRadius: px(18),
                background: TERRACOTTA,
                color: PAPER,
              }}
            >
              <p className="font-serif" style={{ fontSize: px(48) }}>
                Fica mais <em>um pouco.</em>
              </p>
            </div>
          </div>
          {/* Avatar social */}
          <Panel
            className="flex flex-col items-center justify-center"
            style={{ gap: px(36) }}
          >
            <div
              className="grid place-items-center rounded-full"
              style={
                {
                  width: px(230),
                  height: px(230),
                  background: TERRACOTTA,
                  ...MARK_ON_DARK_BG,
                } as React.CSSProperties
              }
            >
              <BrandMark size={130} />
            </div>
            <p
              className="font-mono uppercase"
              style={{
                fontSize: px(15),
                letterSpacing: "0.16em",
                color: MUTED,
              }}
            >
              Avatar · redes sociais
            </p>
          </Panel>
        </div>
      </Slide>

      {/* 16 — Fecho */}
      <Slide n={16} tone="ink">
        <Grid color="rgba(250,247,242,0.04)" />
        <Glow
          style={{
            left: "50%",
            top: "50%",
            width: px(1200),
            height: px(1200),
            transform: "translate(-50%, -50%)",
          }}
          color="rgba(224,122,82,0.18)"
        />
        <div
          className="relative flex flex-1 flex-col items-center justify-center text-center"
          style={MARK_ON_DARK_BG}
        >
          <BrandMark size={200} />
          <p
            className="font-serif"
            style={{ fontSize: px(170), lineHeight: 0.9, marginTop: px(70) }}
          >
            Fica mais <em style={{ color: EMBER }}>um pouco.</em>
          </p>
          <p
            className="font-mono uppercase"
            style={{
              fontSize: px(20),
              letterSpacing: "0.2em",
              marginTop: px(44),
              color: "#a89f92",
            }}
          >
            {BRAND.motto} · idlora.com
          </p>
        </div>
      </Slide>
    </div>
  );
}
