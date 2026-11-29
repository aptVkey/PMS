import { SITE } from "@/lib/site";

// Moldura dos emails enviados aos hóspedes, com a marca do website público
// (creme, tinta, terracota; serifada editorial nos títulos). Os modelos
// guardam só o conteúdo — esta moldura acrescenta cabeçalho, estilos e
// rodapé, para todos os emails terem o mesmo aspeto.
//
// Feito para clientes de email: tabelas, estilos embutidos e fontes com
// alternativa (Gmail/Outlook ignoram as web fonts e usam Georgia/Helvetica).

export const EMAIL_BRAND = {
  canvas: "#f6f1ea",
  surface: "#ede5d9",
  border: "#ddd2c2",
  ink: "#1d1a16",
  muted: "#554e45",
  subdued: "#6a6257",
  accent: "#a3462a",
  serif: "'Instrument Serif', Georgia, 'Times New Roman', serif",
  sans: "'Inter Tight', 'Helvetica Neue', Helvetica, Arial, sans-serif",
};

const B = EMAIL_BRAND;

// Estilos aplicados aos elementos simples do conteúdo. Só se aplicam a tags
// sem atributo style, para o conteúdo poder sempre sobrepor-se.
const ELEMENT_STYLES: Record<string, string> = {
  h1: `margin:0 0 18px;font-family:${B.serif};font-size:34px;line-height:1.1;font-weight:400;letter-spacing:-0.5px;color:${B.ink}`,
  h2: `margin:28px 0 12px;font-family:${B.serif};font-size:24px;line-height:1.15;font-weight:400;color:${B.ink}`,
  p: `margin:0 0 16px;font-family:${B.sans};font-size:15px;line-height:1.65;color:${B.muted}`,
  li: `margin:0 0 6px;font-family:${B.sans};font-size:15px;line-height:1.6;color:${B.muted}`,
  ul: `margin:0 0 16px;padding-left:20px`,
  b: `color:${B.ink};font-weight:600`,
  strong: `color:${B.ink};font-weight:600`,
  a: `color:${B.accent};text-decoration:underline`,
  hr: `border:none;border-top:1px solid ${B.border};margin:32px 0`,
};

// Classes especiais para os modelos (ver ajuda no editor de modelos).
const CLASS_STYLES: Record<string, string> = {
  btn: `display:inline-block;background:${B.ink};color:${B.canvas};text-decoration:none;font-family:${B.sans};font-size:15px;font-weight:600;padding:14px 26px;border-radius:999px`,
  eyebrow: `margin:0 0 14px;font-family:${B.sans};font-size:11px;font-weight:600;letter-spacing:3px;text-transform:uppercase;color:${B.accent}`,
  code: `margin:8px 0 20px;padding:18px 20px;background:${B.surface};border-radius:12px;font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:24px;font-weight:600;letter-spacing:3px;color:${B.ink};text-align:center`,
  details: `margin:0 0 20px;padding:16px 20px;background:${B.surface};border-radius:12px;font-family:${B.sans};font-size:14px;line-height:1.8;color:${B.ink}`,
  muted: `margin:0 0 16px;font-family:${B.sans};font-size:13px;line-height:1.6;color:${B.subdued}`,
  en: `margin:0 0 14px;font-family:${B.sans};font-size:11px;font-weight:600;letter-spacing:3px;text-transform:uppercase;color:${B.subdued}`,
};

export const EMAIL_CONTENT_CLASSES: {
  name: string;
  example: string;
  hint: string;
}[] = [
  {
    name: "btn",
    example: '<a class="btn" href="{{checkin_link}}">Fazer check-in</a>',
    hint: "Botão",
  },
  {
    name: "eyebrow",
    example: '<p class="eyebrow">A sua estadia</p>',
    hint: "Etiqueta por cima do título",
  },
  {
    name: "details",
    example: '<p class="details">Check-in: {{check_in}}</p>',
    hint: "Caixa de detalhes",
  },
  {
    name: "code",
    example: '<p class="code">{{access_code}}</p>',
    hint: "Código em destaque",
  },
  {
    name: "en",
    example: '<p class="en">English</p>',
    hint: "Início da versão em inglês",
  },
];

function styleContent(html: string): string {
  // <tag class="x" ...> sem style → estilo da classe.
  let out = html.replace(
    /<(a|p|div|span)(\s[^>]*?)?\sclass="([a-z-]+)"([^>]*)>/gi,
    (match, tag: string, before = "", cls: string, after: string) => {
      const style = CLASS_STYLES[cls.toLowerCase()];
      if (!style || /style=/i.test(match)) return match;
      return `<${tag}${before} style="${style}"${after}>`;
    },
  );
  // Botões ficam num parágrafo próprio, com espaço à volta.
  out = out.replace(
    /(<a[^>]*style="display:inline-block;background:[^"]*"[^>]*>[\s\S]*?<\/a>)/gi,
    `<div style="margin:6px 0 24px">$1</div>`,
  );
  // Tags simples sem style.
  out = out.replace(
    /<(h1|h2|p|li|ul|b|strong|a|hr)(\s[^>]*)?(\/?)>/gi,
    (match, tag: string, attrs = "", selfClose: string) => {
      if (/style=/i.test(attrs)) return match;
      const style = ELEMENT_STYLES[tag.toLowerCase()];
      return `<${tag}${attrs} style="${style}"${selfClose}>`;
    },
  );
  return out;
}

export function renderBrandedEmail({
  contentHtml,
  preheader = "",
  baseUrl = "",
}: {
  contentHtml: string;
  // Texto curto que aparece na caixa de entrada a seguir ao assunto.
  preheader?: string;
  baseUrl?: string;
}): string {
  const siteUrl = baseUrl ? `${baseUrl}/site` : "";
  const contacts = [SITE.contact.email, SITE.contact.phone]
    .filter(Boolean)
    .join(" · ");
  const year = new Date().getFullYear();

  return `<!doctype html>
<html lang="pt">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${SITE.name}</title>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Inter+Tight:wght@400;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${B.surface}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${B.surface}">
<tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
<tr><td style="padding:0 8px 20px">
<a href="${siteUrl || "#"}" style="text-decoration:none;font-family:${B.serif};font-size:28px;line-height:1;color:${B.ink}">${SITE.name}<span style="color:${B.accent}">.</span></a>
</td></tr>
<tr><td style="background:${B.canvas};border:1px solid ${B.border};border-radius:20px;padding:40px 36px">
${styleContent(contentHtml)}
</td></tr>
<tr><td style="padding:28px 8px 8px">
<p style="margin:0 0 6px;font-family:${B.serif};font-size:20px;color:${B.ink}">${SITE.name}<span style="color:${B.accent}">.</span></p>
<p style="margin:0 0 4px;font-family:${B.sans};font-size:12px;line-height:1.6;color:${B.subdued}">${SITE.tagline}</p>
${contacts ? `<p style="margin:0 0 4px;font-family:${B.sans};font-size:12px;line-height:1.6;color:${B.subdued}">${contacts}</p>` : ""}
${siteUrl ? `<p style="margin:0 0 4px;font-family:${B.sans};font-size:12px;line-height:1.6"><a href="${siteUrl}" style="color:${B.accent};text-decoration:underline">Reserve diretamente no nosso site</a></p>` : ""}
<p style="margin:14px 0 0;font-family:${B.sans};font-size:11px;line-height:1.6;color:${B.subdued}">Recebeu este email porque tem uma reserva connosco. · You received this email because you have a booking with us.<br>© ${year} ${SITE.name}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
