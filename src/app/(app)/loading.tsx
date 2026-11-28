// Esqueleto mostrado enquanto uma página da gestão carrega dados no servidor.
export default function AppLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-6">
      <span className="sr-only">A carregar…</span>
      <div className="flex flex-col gap-3">
        <div className="nx-skeleton h-3 w-32" />
        <div className="nx-skeleton h-8 w-64" />
        <div className="nx-skeleton h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="nx-skeleton h-32 border border-border" />
        ))}
      </div>
      <div className="nx-skeleton h-80 border border-border" />
    </div>
  );
}
