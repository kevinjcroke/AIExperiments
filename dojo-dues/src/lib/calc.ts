/**
 * Pure membership math. No React, no DOM, no storage.
 *
 * All money is in integer cents so totals come out exact. Rules (from the dojo, 2026):
 * - The sale takes a percent off the installment down payment. Paid in full gets the same dollar
 *   amount off (that percent of the same family size and term's down payment).
 * - Paid in full also gets the term's paid-in-full discount on the original price, on top of the sale.
 * - The down payment covers month 1, so installments = down payment + (months - 1) monthly payments.
 * - The sale only runs around Christmas, so a renewal gets it only if it starts a whole number of
 *   years after a purchase made during the sale.
 * - Paying monthly, you can pay more than the down payment today. The down payment is the minimum
 *   (it gets the sale); anything extra gets the term's paid-in-full discount and lowers the monthly
 *   payments, spread evenly over the months left.
 */
import { listPrices, type PricingSheet } from "./pricing";

export type Method = "installments" | "payInFull";
export const METHODS: readonly Method[] = ["installments", "payInFull"];

/** Horizons for the rolling comparison, in months. */
export const HORIZONS = [12, 24] as const;
export type Horizon = (typeof HORIZONS)[number];

export interface OptionSpec {
  members: number;
  months: number;
  method: Method;
  sale: boolean;
  /**
   * Paying monthly only: cash paid today, in cents. Below the down payment it's raised to it; past
   * the point where nothing is left to pay monthly it's capped. Omitted or null: the down payment.
   */
  payToday?: number | null;
}

export interface Quote extends OptionSpec {
  /** Before any discount: down payment + (months - 1) x monthly, or the original paid-in-full price. */
  listPrice: number;
  /** Taken off by the sale (0 when the sale is off). */
  saleDiscount: number;
  /** Taken off for paying in full (0 for installments). */
  payInFullDiscount: number;
  /** Paid today: the down payment after the sale plus any extra, or the whole paid-in-full price. */
  dueToday: number;
  /** The least you can pay today: the down payment after the sale, or the paid-in-full price. */
  minDueToday: number;
  /** The most worth paying today: everything prepaid. Equals minDueToday when paid in full. */
  maxDueToday: number;
  /** Paying monthly: what's paid today beyond the down payment (0 for the dojo's plan). */
  extraToday: number;
  /** Paying monthly: what the extra saves at the term's paid-in-full discount. */
  extraDiscount: number;
  /** Each monthly payment; 0 when paid in full or fully prepaid. */
  monthly: number;
  /** The last monthly payment. It takes the leftover cents when an extra payment doesn't split evenly. */
  lastMonthly: number;
  /** How many monthly payments follow today's. */
  monthlyPayments: number;
  total: number;
  /** total / months. Not rounded: format it at display time. */
  perMonth: number;
  /** total / months / members. Not rounded. */
  perMemberPerMonth: number;
  /** What leaves your account at the start of each month of the term; flows[0] is today. */
  flows: number[];
}

export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

/** percent of an amount in cents, rounded to the cent. */
export function percentOf(cents: number, percent: number): number {
  return Math.round((cents * percent) / 100);
}

/** Dollars the sale takes off this family size and term (the same for both payment methods). */
export function saleAmount(sheet: PricingSheet, members: number, months: number): number {
  return percentOf(toCents(listPrices(sheet, members, months).downPayment), sheet.sale.percentOffDownPayment);
}

export function quote(sheet: PricingSheet, spec: OptionSpec): Quote {
  const { members, months, method, sale } = spec;
  const p = listPrices(sheet, members, months);
  const pct = p.term.payInFullDiscountPercent;
  const saleDiscount = sale ? saleAmount(sheet, members, months) : 0;
  const flows = new Array<number>(months).fill(0);
  let listPrice: number;
  let payInFullDiscount = 0;
  let monthly = 0;
  let lastMonthly = 0;
  let minDueToday: number;
  let maxDueToday: number;
  let extraToday = 0;
  let extraDiscount = 0;

  if (method === "installments") {
    const down = toCents(p.downPayment);
    const n = months - 1;
    const balance = n * toCents(p.monthly);
    listPrice = down + balance;
    minDueToday = down - saleDiscount;
    // Cash that prepays the whole balance at the paid-in-full discount.
    const extraForAll = balance - percentOf(balance, pct);
    maxDueToday = minDueToday + extraForAll;
    extraToday = Math.min(Math.max((spec.payToday ?? minDueToday) - minDueToday, 0), extraForAll);
    // At x% off, each extra dollar pays off 1 / (1 - x%) dollars of the monthly balance.
    const prepaid = extraToday === extraForAll ? balance : Math.min(balance, Math.round((extraToday * 100) / (100 - pct)));
    extraDiscount = prepaid - extraToday;
    const remaining = balance - prepaid;
    // Whole cents each month; the last payment takes the remainder (fewer cents than there are months).
    monthly = n ? Math.floor(remaining / n) : 0;
    lastMonthly = remaining - monthly * (n - 1);
    flows[0] = minDueToday + extraToday;
    for (let t = 1; t < months; t++) flows[t] = t === n ? lastMonthly : monthly;
  } else {
    listPrice = toCents(p.payInFull);
    payInFullDiscount = percentOf(listPrice, pct);
    flows[0] = listPrice - saleDiscount - payInFullDiscount;
    minDueToday = maxDueToday = flows[0];
  }

  const total = sum(flows);
  return {
    ...spec,
    listPrice,
    saleDiscount,
    payInFullDiscount,
    dueToday: flows[0] ?? 0,
    minDueToday,
    maxDueToday,
    extraToday,
    extraDiscount,
    monthly,
    lastMonthly,
    monthlyPayments: flows.slice(1).some((f) => f > 0) ? months - 1 : 0,
    total,
    perMonth: total / months,
    perMemberPerMonth: total / months / members,
    flows,
  };
}

/** The cash-today slider's range: the smallest down payment to the most worth paying on any term. */
export function payTodayRange(sheet: PricingSheet, members: number, sale: boolean): { min: number; max: number } {
  const qs = sheet.terms.map((t) => quote(sheet, { members, months: t.months, method: "installments", sale }));
  return { min: Math.min(...qs.map((q) => q.minDueToday)), max: Math.max(...qs.map((q) => q.maxDueToday)) };
}

/**
 * Where the cash-today slider stops, in cents: the minimum, every round `step` in between, then the
 * maximum. Round stops too close to either end are left out, so no stop is a few cents from another.
 */
export function payTodayStops(range: { min: number; max: number }, step = 5000): number[] {
  const { min, max } = range;
  if (max <= min) return [min];
  const stops = [min];
  for (let v = Math.ceil((min + step / 2) / step) * step; v <= max - step / 2; v += step) stops.push(v);
  stops.push(max);
  return stops;
}

/** The index of the stop closest to `value` (null, or anything below the first stop, is the first). */
export function nearestStop(stops: readonly number[], value: number | null): number {
  if (value === null) return 0;
  let best = 0;
  stops.forEach((s, i) => {
    if (Math.abs(s - value) < Math.abs((stops[best] ?? 0) - value)) best = i;
  });
  return best;
}

/** Every term x payment method for one family size, shortest term first, installments before paid in full. */
export function quoteAll(sheet: PricingSheet, members: number, sale: boolean, payToday: number | null = null): Quote[] {
  return sheet.terms.flatMap((t) => METHODS.map((method) => quote(sheet, { members, months: t.months, method, sale, payToday })));
}

/** The option with the lowest effective cost per month (ties go to the lower total). */
export function cheapestPerMonth(quotes: readonly Quote[]): Quote {
  const [first, ...rest] = quotes;
  if (!first) throw new RangeError("no quotes");
  return rest.reduce((best, q) => (q.perMonth < best.perMonth || (q.perMonth === best.perMonth && q.total < best.total) ? q : best), first);
}

// ---------- the return on paying in full ----------

export interface Prepay {
  months: number;
  /** The base plan's total minus the up-front plan's total. */
  saved: number;
  /** How much more the up-front plan takes today: the extra cash it ties up. */
  extraToday: number;
  /** Paying up front as an investment: -extraToday now, then each smaller (or skipped) payment back. */
  flows: number[];
  /** Monthly internal rate of return of `flows`; null when it has none (nothing extra paid up front). */
  monthlyRate: number | null;
  /** monthlyRate x 12, the nominal annual rate (APR). A fraction: 0.109 is 10.9%. */
  apr: number | null;
}

/** The return on paying more up front: `upFront` instead of `base`, for the same term. */
export function upFrontReturn(base: Quote, upFront: Quote): Prepay {
  if (base.months !== upFront.months) throw new RangeError("compare the same term");
  const flows = base.flows.map((f, t) => f - (upFront.flows[t] ?? 0));
  const monthlyRate = irr(flows);
  return {
    months: base.months,
    saved: base.total - upFront.total,
    extraToday: upFront.dueToday - base.dueToday,
    flows,
    monthlyRate,
    apr: monthlyRate === null ? null : monthlyRate * 12,
  };
}

/** Paying in full instead of paying monthly (with whatever is paid today on the monthly plan). */
export function prepay(installments: Quote, payInFull: Quote): Prepay {
  if (installments.method !== "installments" || payInFull.method !== "payInFull") throw new TypeError("prepay(installments, payInFull)");
  return upFrontReturn(installments, payInFull);
}

/** Prepay analysis for every term on the sheet. */
export function prepayAll(sheet: PricingSheet, members: number, sale: boolean, payToday: number | null = null): Prepay[] {
  return sheet.terms.map((t) =>
    prepay(
      quote(sheet, { members, months: t.months, method: "installments", sale, payToday }),
      quote(sheet, { members, months: t.months, method: "payInFull", sale }),
    ),
  );
}

/** The return on paying more than the down payment today, for every term (paying monthly). */
export function extraAll(sheet: PricingSheet, members: number, sale: boolean, payToday: number | null): Prepay[] {
  return sheet.terms.map((t) =>
    upFrontReturn(
      quote(sheet, { members, months: t.months, method: "installments", sale }),
      quote(sheet, { members, months: t.months, method: "installments", sale, payToday }),
    ),
  );
}

/** Net present value of monthly cash flows (flows[0] is today) at a monthly rate. */
export function npv(flows: readonly number[], monthlyRate: number): number {
  let v = 0;
  let d = 1;
  for (const f of flows) {
    v += f / d;
    d *= 1 + monthlyRate;
  }
  return v;
}

/**
 * The monthly rate that makes npv(flows) zero, found by bisection. Returns null unless the flows
 * have both signs and a root in (-99%, +1000%) a month. Prepay flows (one outflow, then inflows)
 * have exactly one root, so bisection always finds the right one.
 */
export function irr(flows: readonly number[]): number | null {
  if (!flows.some((f) => f < 0) || !flows.some((f) => f > 0)) return null;
  let lo = -0.99;
  let hi = 10;
  let fLo = npv(flows, lo);
  if (Math.sign(fLo) === Math.sign(npv(flows, hi))) return null;
  for (let i = 0; i < 200 && hi - lo > 1e-15; i++) {
    const mid = (lo + hi) / 2;
    const fMid = npv(flows, mid);
    if (fMid === 0) return mid;
    if (Math.sign(fMid) === Math.sign(fLo)) {
      lo = mid;
      fLo = fMid;
    } else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * What a stream of payments is worth today if the money would otherwise earn `annualRate` (a
 * fraction, compounded monthly, the same basis as the prepay APR).
 */
export function presentValue(flows: readonly number[], annualRate: number): number {
  return npv(flows, annualRate / 12);
}

// ---------- rolling comparison over a horizon ----------

/** True when a term starting `startMonth` months from now gets the sale. */
export function saleAppliesAt(startMonth: number, saleNow: boolean): boolean {
  return saleNow && startMonth % 12 === 0;
}

export interface Renewal {
  /** Months from now that this term starts (0 = today). */
  start: number;
  quote: Quote;
}

export interface RollingPlan {
  months: number;
  method: Method;
  horizon: number;
  /** One entry per term bought, in order. The first is today's purchase. */
  renewals: Renewal[];
  total: number;
  /** total / horizon. */
  perMonth: number;
  perMemberPerMonth: number;
  /** Every payment over the horizon, by month; flows[0] is today. */
  flows: number[];
}

/**
 * Cover `horizon` months by buying the same term back to back. Renewals are priced from the same
 * sheet (Legacy pricing) and get the sale only when they land on the next sale season. Cash paid
 * today (`payToday`) only goes to today's purchase; renewals start from the dojo's down payment.
 */
export function rollingPlan(sheet: PricingSheet, spec: OptionSpec, horizon: number): RollingPlan {
  const { members, months, method, sale, payToday = null } = spec;
  if (horizon % months !== 0) throw new RangeError(`${months}-month terms don't fill ${horizon} months`);
  const renewals: Renewal[] = [];
  for (let start = 0; start < horizon; start += months) {
    renewals.push({ start, quote: quote(sheet, { members, months, method, sale: saleAppliesAt(start, sale), payToday: start === 0 ? payToday : null }) });
  }
  const flows = renewals.flatMap((r) => r.quote.flows);
  const total = sum(flows);
  return { months, method, horizon, renewals, total, perMonth: total / horizon, perMemberPerMonth: total / horizon / members, flows };
}

/** Terms on the sheet that fill the horizon exactly. */
export function termsForHorizon(sheet: PricingSheet, horizon: number): number[] {
  return sheet.terms.map((t) => t.months).filter((m) => m <= horizon && horizon % m === 0);
}

export function rollingPlans(sheet: PricingSheet, members: number, sale: boolean, horizon: number, payToday: number | null = null): RollingPlan[] {
  return termsForHorizon(sheet, horizon).flatMap((months) =>
    METHODS.map((method) => rollingPlan(sheet, { members, months, method, sale, payToday }, horizon)),
  );
}

export interface RankedPlan {
  plan: RollingPlan;
  /** Cost in today's dollars at the savings rate; equals total when there's no savings rate. */
  presentValue: number;
  /** How much worse than the best plan, by the ranking measure (0 for the best). */
  behindBest: number;
}

/**
 * Rank plans best first: by total cost, or with a savings rate by cost in today's dollars (money
 * paid later can earn interest meanwhile). Ties go to the lower total, then the shorter term.
 */
export function rankPlans(plans: readonly RollingPlan[], savingsRate: number | null): RankedPlan[] {
  const rate = savingsRate ?? 0;
  const ranked = plans
    .map((plan) => ({ plan, presentValue: rate ? presentValue(plan.flows, rate) : plan.total }))
    .sort((a, b) => a.presentValue - b.presentValue || a.plan.total - b.plan.total || a.plan.months - b.plan.months);
  const best = ranked[0]?.presentValue ?? 0;
  return ranked.map((r) => ({ ...r, behindBest: r.presentValue - best }));
}

// ---------- everything the screen needs ----------

export interface Inputs {
  members: number;
  sale: boolean;
  horizon: number;
  /** Annual rate your savings earn, as a fraction (0.04 = 4%); null when not given. */
  savingsRate: number | null;
  /** Cash paid today on the monthly plans, in cents; null for the dojo's down payment. */
  payToday?: number | null;
}

export interface Analysis {
  inputs: Inputs;
  /** All six options, shortest term first. */
  quotes: Quote[];
  cheapest: Quote;
  /** Paying in full vs the monthly plan as quoted (with any extra paid today), per term. */
  prepays: Prepay[];
  /** The return on the extra paid today on the monthly plan, per term (all zero without one). */
  extras: Prepay[];
  /** Rolling plans over the horizon, best first. */
  ranked: RankedPlan[];
  /** Terms that don't fill the horizon exactly, e.g. a 2-year term over 12 months (not in `ranked`). */
  outsideHorizon: number[];
}

export function analyze(sheet: PricingSheet, inputs: Inputs): Analysis {
  const { members, sale, horizon, savingsRate, payToday = null } = inputs;
  const quotes = quoteAll(sheet, members, sale, payToday);
  const fits = termsForHorizon(sheet, horizon);
  return {
    inputs,
    quotes,
    cheapest: cheapestPerMonth(quotes),
    prepays: prepayAll(sheet, members, sale, payToday),
    extras: extraAll(sheet, members, sale, payToday),
    ranked: rankPlans(rollingPlans(sheet, members, sale, horizon, payToday), savingsRate),
    outsideHorizon: sheet.terms.map((t) => t.months).filter((m) => !fits.includes(m)),
  };
}

function sum(xs: readonly number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}
