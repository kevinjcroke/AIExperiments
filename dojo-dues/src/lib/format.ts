import type { Method, RollingPlan } from "./calc";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Cents to "$1,835.04", rounded to the cent. */
export function money(cents: number): string {
  // `|| 0` turns -0 into 0 so tiny negative rounding never shows as "-$0.00".
  return usd.format((Math.round(cents) || 0) / 100);
}

/** A fraction to "10.90%". */
export function percent(fraction: number, digits = 2): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

/** "6-month", "1-year", "2-year". */
export function termAdjective(months: number): string {
  return months % 12 === 0 ? `${months / 12}-year` : `${months}-month`;
}

/** "6 months", "1 year", "2 years". */
export function termLength(months: number): string {
  if (months % 12 === 0) return months === 12 ? "1 year" : `${months / 12} years`;
  return months === 1 ? "1 month" : `${months} months`;
}

export const METHOD_LABEL: Record<Method, string> = { installments: "Monthly", payInFull: "Paid in full" };

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six"];
const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);

/** "one 2-year term, paid in full" / "two 1-year terms, each paid in full" / "four 6-month terms, paid monthly". */
export function planName(plan: Pick<RollingPlan, "months" | "method" | "renewals">): string {
  const n = plan.renewals.length;
  const terms = `${numberWord(n)} ${termAdjective(plan.months)} term${n === 1 ? "" : "s"}`;
  if (plan.method === "installments") return `${terms}, paid monthly`;
  return `${terms}, ${n === 1 ? "" : "each "}paid in full`;
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export type RateInput = { rate: number | null; error: string | null };

/**
 * Parse the "my savings rate %" box. Blank means no rate. Accepts "4", "4.5", "4.5%", ".5".
 * Returns the rate as a fraction (4.5 -> 0.045).
 */
export function parseRate(text: string): RateInput {
  const t = text.trim().replace(/\s*%$/, "");
  if (!t) return { rate: null, error: null };
  if (!/^(\d{1,3}(\.\d*)?|\.\d+)$/.test(t)) return { rate: null, error: "Enter a number, like 4.5" };
  const n = Number(t);
  if (!Number.isFinite(n) || n > 100) return { rate: null, error: "Enter a rate from 0 to 100" };
  return { rate: n / 100, error: null };
}
