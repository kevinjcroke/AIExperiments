/** The plain-English recommendation. Pure: built only from an Analysis and the sheet. */
import { HORIZONS, type Analysis } from "./calc";
import { capitalize, money, percent, planName, termAdjective } from "./format";
import type { PricingSheet } from "./pricing";

export interface Recommendation {
  headline: string;
  /** Short supporting sentences, most important first. */
  points: string[];
}

/** Differences under half a cent count as a tie. */
const TIE = 0.5;

export function recommend(a: Analysis, sheet: PricingSheet): Recommendation {
  const { horizon, savingsRate } = a.inputs;
  const [best, runnerUp] = a.ranked;
  if (!best) return { headline: `No term on the sheet fills ${horizon} months.`, points: [] };

  const plan = best.plan;
  const discounted = savingsRate !== null && savingsRate > 0;
  const points: string[] = [];

  // 1. How it beats the next best plan.
  if (runnerUp) {
    const gap = runnerUp.behindBest;
    if (gap < TIE) points.push(`It ties with ${planName(runnerUp.plan)}.`);
    else if (discounted) points.push(`That's ${money(gap)} better in today's dollars than the next best, ${planName(runnerUp.plan)}.`);
    else points.push(`That's ${money(gap)} less than the next best, ${planName(runnerUp.plan)} (${money(runnerUp.plan.total)}).`);
  }

  // 2. Paying in full vs monthly for this term: what it costs up front and what it returns.
  const pp = a.prepays.find((p) => p.months === plan.months);
  const inst = a.quotes.find((q) => q.months === plan.months && q.method === "installments");
  if (pp && inst && pp.apr !== null) {
    const apr = percent(pp.apr);
    if (plan.method === "payInFull") {
      let s =
        `Paying in full takes ${money(pp.extraToday)} more today than the ${money(inst.dueToday)} down payment and saves ${money(pp.saved)}` +
        `${plan.renewals.length > 1 ? " per term" : ""}. Skipping ${inst.monthlyPayments} monthly payments pays that back at ${apr} APR.`;
      if (savingsRate === null) s += " Add your savings rate to compare.";
      else if (pp.apr > savingsRate) s += ` That beats the ${percent(savingsRate)} your savings earn.`;
      else s += ` That's no better than the ${percent(savingsRate)} your savings earn.`;
      points.push(s);
    } else if (savingsRate !== null && pp.apr <= savingsRate) {
      points.push(
        `Paying in full would save ${money(pp.saved)}${plan.renewals.length > 1 ? " per term" : ""}, but the extra ${money(pp.extraToday)} up front ` +
          `only returns ${apr} APR, less than the ${percent(savingsRate)} your savings earn. Keep the cash and pay monthly.`,
      );
    } else {
      points.push("Paying monthly costs less here than paying in full.");
    }
  }

  // 3. Why an option that's cheaper per month on the comparison table isn't the pick.
  const first = plan.renewals[0]?.quote;
  if (first) {
    const fits = (months: number) => a.ranked.some((r) => r.plan.months === months);
    const cheaper = a.quotes
      .filter((q) => fits(q.months) && q.perMonth < first.perMonth - TIE / 100)
      .sort((x, y) => x.perMonth - y.perMonth)[0];
    const rival = cheaper && a.ranked.find((r) => r.plan.months === cheaper.months && r.plan.method === cheaper.method);
    if (cheaper && rival && rival.behindBest >= TIE) {
      const missesSale = a.inputs.sale && rival.plan.renewals.some((r) => !r.quote.sale);
      const how = cheaper.method === "payInFull" ? "paid in full" : "paid monthly";
      points.push(
        `${capitalize(termAdjective(cheaper.months))} terms ${how} look cheaper per month (${money(cheaper.perMonth)} vs ${money(first.perMonth)})` +
          (missesSale ? `, but renewals outside the sale season miss the ${sheet.sale.name}` : "") +
          (discounted
            ? `, so over ${horizon} months they come out ${money(rival.behindBest)} behind in today's dollars.`
            : `, so over ${horizon} months they cost ${money(rival.behindBest)} more.`),
      );
    } else if (!fits(a.cheapest.months) && a.cheapest.perMonth < first.perMonth - TIE / 100) {
      const longer = HORIZONS.find((h) => h >= a.cheapest.months && h % a.cheapest.months === 0);
      const how = a.cheapest.method === "payInFull" ? "paid in full" : "paid monthly";
      points.push(
        `The ${termAdjective(a.cheapest.months)} term ${how} has the lowest monthly cost (${money(a.cheapest.perMonth)}), but it runs past ${horizon} months.` +
          (longer ? ` Switch to ${longer} months to weigh it.` : ""),
      );
    }
  }

  return { headline: `Best over ${horizon} months: ${planName(plan)}.`, points };
}
