import Link from "next/link";

// 404 do website público (tema quente do site, não o da plataforma).
export function SiteNotFoundContent() {
  return (
    <section className="mx-auto flex min-h-[70svh] max-w-[1280px] flex-col justify-center px-5 py-24 md:px-10">
      <p className="site-eyebrow">Erro 404</p>
      <h1 className="site-display mt-6 text-[clamp(48px,8vw,112px)] leading-[0.95]">
        Esta porta
        <br />
        <em>não abre.</em>
      </h1>
      <p className="mt-8 max-w-md text-[17px] leading-relaxed text-ink-muted">
        A página que procuras mudou de sítio ou já não existe. As nossas casas
        continuam no mesmo lugar.
      </p>
      <Link
        href="/site#alojamentos"
        className="mt-10 w-fit rounded-pill bg-ink px-6 py-3 text-[14px] font-medium text-canvas hover:bg-action"
      >
        Ver as casas →
      </Link>
    </section>
  );
}
