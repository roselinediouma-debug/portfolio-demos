/** Formatting helpers for financial figures (French locale, k€ / M€). */

export function fmtK(value: number, opts: { sign?: boolean } = {}): string {
  const sign = opts.sign && value > 0 ? "+" : "";
  if (Math.abs(value) >= 1000) {
    return `${sign}${(value / 1000).toLocaleString("fr-FR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} M€`;
  }
  return `${sign}${Math.round(value).toLocaleString("fr-FR")} k€`;
}

export function fmtEuro(value: number): string {
  return value.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
}

export function fmtPct(value: number, opts: { sign?: boolean; digits?: number } = {}): string {
  const sign = opts.sign && value > 0 ? "+" : "";
  return `${sign}${value.toLocaleString("fr-FR", {
    minimumFractionDigits: opts.digits ?? 1,
    maximumFractionDigits: opts.digits ?? 1,
  })} %`;
}

export function fmtNum(value: number, digits = 0): string {
  return value.toLocaleString("fr-FR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** Semantic color for a variance where positive is good (unless inverted). */
export function varianceTone(value: number, invert = false): "pos" | "neg" | "neutral" {
  const v = invert ? -value : value;
  if (Math.abs(value) < 0.0001) return "neutral";
  return v >= 0 ? "pos" : "neg";
}
