import type { Metadata } from "next";
import { BrandLogo, BrandMark } from "@/components/brand/logo";
import { BRAND } from "@/lib/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Entrar",
};

const SIGNALS = [
  "Reservas diretas",
  "Channel manager iCal",
  "CRM de hóspedes",
  "Preços dinâmicos",
  "Caixa e relatórios",
  "Equipas e limpezas",
  "E-mail marketing",
  "Assistente IA",
];

export default function LoginPage() {
  return (
    <div className="nx-brand relative isolate flex min-h-svh flex-col overflow-hidden bg-surface-1 text-ink md:flex-row">
      <div aria-hidden className="nx-ambient" />

      {/* Painel de marca */}
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-border p-12 md:flex md:w-[55%] xl:p-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 top-1/2 h-[620px] w-[620px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(192,122,38,0.16),transparent_62%)] blur-2xl"
        />
        <BrandLogo size={34} animated wordClassName="text-ink" />

        <div className="relative max-w-xl">
          <p className="ui-eyebrow mb-6 font-mono text-[11px] uppercase tracking-[0.2em] text-action">
            {BRAND.motto}
          </p>
          <h1 className="font-serif text-[clamp(60px,7vw,112px)] font-normal leading-[0.92] tracking-[-0.02em]">
            Cada noite
            <br />
            <em className="text-action">conta.</em>
          </h1>
          <p className="mt-8 max-w-md text-[16px] leading-relaxed text-ink-muted">
            {BRAND.description} Feito para quem gere alojamento local como quem
            gere um portfólio.
          </p>
        </div>

        <div className="relative">
          <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
            <div className="flex w-max animate-[nx-marquee_38s_linear_infinite] gap-8 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-subdued motion-reduce:animate-none">
              {[...SIGNALS, ...SIGNALS].map((signal, index) => (
                <span key={index} className="flex items-center gap-8">
                  {signal}
                  <span className="h-1 w-1 rounded-full bg-action" />
                </span>
              ))}
            </div>
          </div>
          <p className="mt-6 font-mono text-[11px] text-ink-subdued">
            © {new Date().getFullYear()} {BRAND.name}
          </p>
        </div>
      </section>

      {/* Formulário */}
      <section className="relative flex flex-1 items-center justify-center px-5 py-12">
        <div className="nx-page w-full max-w-sm">
          <div className="mb-10 md:hidden">
            <BrandLogo size={32} animated wordClassName="text-ink" />
            <p className="mt-6 text-[40px] font-semibold leading-none tracking-[-0.055em]">
              Cada noite <span className="nx-gradient-text">conta.</span>
            </p>
          </div>

          <div className="mb-8 flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-subdued">
                Acesso seguro
              </p>
              <h2 className="mt-2 font-serif text-[36px] font-normal leading-tight tracking-[-0.01em] text-ink">
                Bem-vindo de volta
              </h2>
              <p className="mt-1.5 text-body text-ink-muted">
                Entra para abrir o teu terminal de gestão.
              </p>
            </div>
            <BrandMark
              size={40}
              className="hidden shrink-0 opacity-80 sm:block md:hidden"
            />
          </div>

          <div className="relative rounded-lg border border-border bg-canvas/80 p-6 shadow-popover backdrop-blur-xl">
            <span
              aria-hidden
              className="absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-action/70 to-transparent"
            />
            <LoginForm />
          </div>

          <p className="mt-6 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subdued">
            <span className="nx-live !h-1.5 !w-1.5" />
            Ligação encriptada · Sessão protegida
          </p>
        </div>
      </section>
    </div>
  );
}
