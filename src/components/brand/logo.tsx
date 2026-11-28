// Logótipo Noctiva.
// Símbolo: um "N" desenhado num só traço contínuo cujo último segmento sobe
// e termina num ponto luminoso — a noite (N), a curva ascendente da receita
// e a estrela que marca cada noite vendida. "Cada noite conta."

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
        className="fill-[var(--nx-mark-bg,#0f1218)] stroke-[var(--nx-mark-rim,rgba(255,255,255,0.1))]"
      />
      <path
        className="nx-mark-stroke"
        d="M9.5 22.5V9.5L22.5 22.5V11.5"
        stroke="var(--nx-mark-ink,#eef1f6)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
      />
      <circle
        className="nx-mark-star"
        cx="22.5"
        cy="7.6"
        r="2.1"
        fill="var(--nx-mark-accent,#d1fe49)"
      />
    </svg>
  );
}

export function BrandLogo({
  size = 32,
  className = "",
  wordClassName = "",
  animated = false,
}: {
  size?: number;
  className?: string;
  wordClassName?: string;
  animated?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark size={size} animated={animated} />
      <span
        className={`font-semibold tracking-[-0.045em] ${wordClassName}`}
        style={{ fontSize: size * 0.66 }}
      >
        noctiva
      </span>
    </span>
  );
}
