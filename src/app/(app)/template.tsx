// O template volta a montar em cada navegação: é o que dá a entrada suave
// (fade + subida) a cada página da área de gestão.
export default function AppTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="nx-page">{children}</div>;
}
