// Formatação de números em português de Portugal, num só sítio.
// Regras pt-PT: vírgula decimal e espaço como separador de milhares
// (a partir de 5 dígitos — 1234,00 € / 12 345,00 €).

const currency = new Intl.NumberFormat("pt-PT", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const decimalFormats = new Map<string, Intl.NumberFormat>();
function decimalFormat(min: number, max: number): Intl.NumberFormat {
  const key = `${min}-${max}`;
  let format = decimalFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat("pt-PT", {
      minimumFractionDigits: min,
      maximumFractionDigits: max,
    });
    decimalFormats.set(key, format);
  }
  return format;
}

// 89143.35 → "89 143,35 €"
export function formatCurrency(value: number): string {
  return currency.format(Number.isFinite(value) ? value : 0);
}

// Número com casas decimais fixas: formatDecimal(5, 1) → "5,0"
export function formatDecimal(value: number, decimals = 1): string {
  return decimalFormat(decimals, decimals).format(
    Number.isFinite(value) ? value : 0,
  );
}

// Inteiro com separador de milhares: 12345 → "12 345"
export function formatNumber(value: number): string {
  return decimalFormat(0, 0).format(Number.isFinite(value) ? value : 0);
}

// Valor já em pontos percentuais: formatPercent(43.4) → "43,4%"
export function formatPercent(value: number, decimals = 1): string {
  return `${formatDecimal(value, decimals)}%`;
}

// Escolhe singular/plural: plural(1, "hóspede", "hóspedes") → "hóspede"
export function plural(count: number, singular: string, pluralForm: string) {
  return Math.abs(count) === 1 ? singular : pluralForm;
}

// Contagem com a palavra certa: countLabel(1, "noite", "noites") → "1 noite"
export function countLabel(
  count: number,
  singular: string,
  pluralForm: string,
): string {
  return `${formatNumber(count)} ${plural(count, singular, pluralForm)}`;
}
