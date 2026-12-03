// Logótipo Idlora.
// Símbolo: uma porta em arco (a casa) com um "i" minúsculo lá dentro — o
// hóspede que chega. O ponto do "i" é a luz que fica acesa à espera dele,
// em terracota. "Fica mais um pouco."

// Geometria partilhada pelo símbolo, pelo favicon e pela apresentação.
export const MARK_ARCH = "M10 24.5V15a6 6 0 0 1 12 0v9.5";
export const MARK_STEM = "M16 24.5v-4.6";
export const MARK_DOT = { cx: 16, cy: 15.4, r: 1.95 };

export function BrandMark({
  size = 32,
  className = "",
  animated = false,
  title,
}: {
  size?: number;
  className?: string;
  // Desenha o traço ao montar (ecrã de login, página da marca).
  animated?: boolean;
  title?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={`${animated ? "nx-mark-animated" : ""} ${className}`}
    >
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="9"
        className="fill-[var(--nx-mark-bg,#1d1a16)] stroke-[var(--nx-mark-rim,transparent)]"
      />
      <path
        className="nx-mark-stroke"
        d={MARK_ARCH}
        stroke="var(--nx-mark-ink,#f6f1ea)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
      />
      <path
        className="nx-mark-stroke nx-mark-stroke-2"
        d={MARK_STEM}
        stroke="var(--nx-mark-ink,#f6f1ea)"
        strokeWidth="2.4"
        strokeLinecap="round"
        pathLength={1}
      />
      <circle
        className="nx-mark-star"
        cx={MARK_DOT.cx}
        cy={MARK_DOT.cy}
        r={MARK_DOT.r}
        fill="var(--nx-mark-accent,#e07a52)"
      />
    </svg>
  );
}

export function BrandLogo({
  size = 32,
  className = "",
  wordClassName = "",
  animated = false,
  mark = true,
}: {
  size?: number;
  className?: string;
  wordClassName?: string;
  animated?: boolean;
  // false: só a palavra "Idlora.", sem o símbolo (usado na plataforma).
  mark?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {mark && <BrandMark size={size} animated={animated} />}
      <span
        className={`font-serif leading-none tracking-[-0.01em] ${wordClassName}`}
        style={{ fontSize: size * 0.86 }}
      >
        Idlora<span className="text-action">.</span>
      </span>
    </span>
  );
}
