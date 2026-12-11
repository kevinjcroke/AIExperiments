/** The plain-English recommendation. Pure: built only from an Analysis and the sheet. */
import { HORIZONS, type Analysis } from "./calc";
import { capitalize, money, percent, planName, termAdjective } from "./format";
import type { PricingSheet } from "./pricing";

/** What a supporting sentence is about, so the UI can give it an icon. */
export type PointKind = "versus" | "prepay" | "why";

export interface Recommendation {
  /** One sentence: "Best over 24 months: one 2-year term, paid in full." */
  headline: string;
  /** Short supporting sentences, most important first. */
  points: { kind: PointKind; text: string }[];
}

/** Differences under half a cent count as a tie. */
const TIE = 0.5;

export function recommend(a: Analysis, sheet: PricingSheet): Recommendation {
  const { horizon, savingsRate } = a.inputs;
  const [best, runnerUp] = a.ranked;
  if (!best) return { headline: `No term on the sheet fills ${horizon} months.`, points: [] };

  const plan = best.plan;
  const discounted = savingsRate !== null && savingsRate > 0;
  const points: Recommendation["points"] = [];

  // 1. How it beats the next best plan.
  if (runnerUp) {
    const gap = runnerUp.behindBest;
    if (gap < TIE) points.push({ kind: "versus", text: `It ties with ${planName(runnerUp.plan)}.` });
    else if (discounted) points.push({ kind: "versus", text: `That's ${money(gap)} better in today's dollars than the next best, ${planName(runnerUp.plan)}.` });
    else points.push({ kind: "versus", text: `That's ${money(gap)} less than the next best, ${planName(runnerUp.plan)} (${money(runnerUp.plan.total)}).` });
  }

  // 2. Paying in full vs monthly for this term: what it costs up front and what it returns.
  const pp = a.prepays.find((p) => p.months === plan.months);
  const inst = a.quotes.find((q) => q.months === plan.months && q.method === "installments");
  const extra = a.extras.find((p) => p.months === plan.months);
  const several = plan.renewals.length > 1;
  if (pp && inst) {
    // Extra cash today only goes to the first term, so savings then differ term to term.
    const perTerm = several ? (inst.extraToday > 0 ? " on the first term" : " per term") : "";
    const monthlyToday =
      inst.extraToday === 0
        ? `the ${money(inst.dueToday)} down payment`
        : inst.monthlyPayments === 0
          ? `paying off the monthly plan up front (${money(inst.dueToday)})`
          : `your ${money(inst.dueToday)} down payment`;
    if (plan.method === "installments" && inst.extraToday > 0) {
      // Paying monthly with extra today: point 2b covers what the extra earns.
    } else if (pp.apr !== null) {
      const apr = percent(pp.apr);
      if (plan.method === "payInFull") {
        let s =
          `Paying in full takes ${money(pp.extraToday)} more today than ${monthlyToday} and saves ${money(pp.saved)}${perTerm}. ` +
          `Skipping ${inst.monthlyPayments} monthly payments pays that back at ${apr} APR.`;
        if (savingsRate === null) s += " Add your savings rate to compare.";
        else if (pp.apr > savingsRate) s += ` That beats the ${percent(savingsRate)} your savings earn.`;
        else s += ` That's no better than the ${percent(savingsRate)} your savings earn.`;
        points.push({ kind: "prepay", text: s });
      } else if (savingsRate !== null && pp.apr <= savingsRate) {
        points.push({
          kind: "prepay",
          text:
            `Paying in full would save ${money(pp.saved)}${perTerm}, but the extra ${money(pp.extraToday)} up front ` +
            `only returns ${apr} APR, less than the ${percent(savingsRate)} your savings earn. Keep the cash and pay monthly.`,
        });
      } else {
        points.push({ kind: "prepay", text: "Paying monthly costs less here than paying in full." });
      }
    } else if (pp.extraToday <= 0 && pp.saved > 0) {
      // Paying this much today on the monthly plan: paying in full takes no more cash and costs less.
      const today = pp.extraToday < 0 ? `${money(-pp.extraToday)} less today than` : "the same cash today as";
      points.push({
        kind: "prepay",
        text: `Paying in full takes ${today} ${monthlyToday} and saves ${money(pp.saved)}${perTerm}, because its discount covers the down payment too.`,
      });
    }
  }

  // 2b. Paying monthly with extra cash today: what the extra earns.
  if (plan.method === "installments" && inst && extra && extra.extraToday > 0 && extra.apr !== null) {
    let s = `Your ${money(extra.extraToday)} extra today saves ${money(extra.saved)}${several ? " on the first term" : ""}, a return of ${percent(extra.apr)} APR.`;
    if (savingsRate !== null) {
      s += extra.apr > savingsRate ? ` That beats the ${percent(savingsRate)} your savings earn.` : ` That's less than the ${percent(savingsRate)} your savings earn, so pay just the down payment.`;
    }
    points.push({ kind: "prepay", text: s });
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
      // Blame the sale only when the rival misses it more often than the pick does.
      const missed = (p: typeof plan) => p.renewals.filter((r) => !r.quote.sale).length;
      const missesSale = a.inputs.sale && missed(rival.plan) > missed(plan);
      const how = cheaper.method === "payInFull" ? "paid in full" : "paid monthly";
      const behind = discounted ? `come out ${money(rival.behindBest)} behind in today's dollars` : `cost ${money(rival.behindBest)} more`;
      const reason = missesSale
        ? `, but renewals outside the sale season miss the ${sheet.sale.name}, so over ${horizon} months they ${behind}.`
        : discounted
          ? `, but counting what your savings would earn meanwhile, over ${horizon} months they ${behind}.`
          : `, but over ${horizon} months they ${behind}.`;
      points.push({
        kind: "why",
        text: `${capitalize(termAdjective(cheaper.months))} terms ${how} look cheaper per month (${money(cheaper.perMonth)} vs ${money(first.perMonth)})${reason}`,
      });
    } else if (!fits(a.cheapest.months) && a.cheapest.perMonth < first.perMonth - TIE / 100) {
      const longer = HORIZONS.find((h) => h >= a.cheapest.months && h % a.cheapest.months === 0);
      const how = a.cheapest.method === "payInFull" ? "paid in full" : "paid monthly";
      points.push({
        kind: "why",
        text:
          `The ${termAdjective(a.cheapest.months)} term ${how} has the lowest monthly cost (${money(a.cheapest.perMonth)}), but it runs past ${horizon} months.` +
          (longer ? ` Switch to ${longer} months to weigh it.` : ""),
      });
    }
  }

  return { headline: `Best over ${horizon} months: ${planName(plan)}.`, points };
}
