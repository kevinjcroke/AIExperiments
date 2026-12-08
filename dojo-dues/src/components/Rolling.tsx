import { HORIZONS, type Analysis, type RollingPlan } from "../lib/calc";
import { capitalize, money, percent, planName, termAdjective } from "../lib/format";
import type { PricingSheet } from "../lib/pricing";

export function Rolling({ analysis, sheet }: { analysis: Analysis; sheet: PricingSheet }) {
  const { horizon, sale, savingsRate } = analysis.inputs;
  const discounted = savingsRate !== null && savingsRate > 0;

  return (
    <section aria-labelledby="rolling-heading" className="flex flex-col gap-3">
      <div>
        <h2 id="rolling-heading" className="m-0 text-xl font-bold">
          Covering {horizon} months
        </h2>
        <p className="mt-1 mb-0 text-[15px] text-ink-2">
          The same term bought back to back, {discounted ? `ranked in today's dollars at your ${percent(savingsRate)} savings rate` : "cheapest first"}.{" "}
          {sale
            ? `A renewal gets the ${sheet.sale.name} only if it starts ${sheet.sale.when}, a whole number of years from now.`
            : `With the sale off, no term gets it, renewals included.`}
        </p>
      </div>

      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {analysis.ranked.map((r, i) => (
          <li
            key={`${r.plan.months}-${r.plan.method}`}
            className={`grid grid-cols-1 gap-3 rounded-[14px] border bg-card p-4 sm:grid-cols-[1fr_auto] sm:items-center ${i === 0 ? "border-seal-line shadow-card" : "border-line"}`}
          >
            <div className="flex min-w-0 flex-col gap-2">
              <p className="m-0 flex flex-wrap items-center gap-2 font-semibold">
                {i === 0 && <span className="rounded-full bg-seal px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">Best</span>}
                {capitalize(planName(r.plan))}
              </p>
              <Timeline plan={r.plan} />
            </div>
            <div className="tabular flex items-baseline justify-between gap-3 sm:min-w-44 sm:flex-col sm:items-end sm:gap-0.5">
              <span className="text-lg font-bold">{money(r.plan.total)}</span>
              <span className="text-[13px] text-ink-3">
                {money(r.plan.perMonth)}/mo{discounted && <> · {money(r.presentValue)} today</>}
              </span>
              <span className={`text-[13px] font-semibold ${i === 0 ? "text-good" : "text-ink-2"}`}>
                {i === 0 ? "Lowest" : `+${money(r.behindBest)}${discounted ? " in today's $" : ""}`}
              </span>
            </div>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-1 text-[13px] leading-snug text-ink-3">
        {analysis.outsideHorizon.map((m) => {
          const fits = HORIZONS.find((h) => h >= m && h % m === 0);
          return (
            <p key={m} className="m-0">
              The {termAdjective(m)} term doesn't fit in {horizon} months.{fits && fits !== horizon ? ` Switch to ${fits} months to include it.` : ""}
            </p>
          );
        })}
        <p className="m-0">
          Renewals are priced from the {sheet.year} sheet. If prices go up, the longer terms come out further ahead.
        </p>
      </div>
    </section>
  );
}

function Timeline({ plan }: { plan: RollingPlan }) {
  return (
    <ol className="m-0 flex list-none gap-1 p-0" aria-label="Terms in order">
      {plan.renewals.map((r) => (
        <li
          key={r.start}
          className={`tabular min-w-0 flex-1 rounded-[8px] border px-1.5 py-1 text-center ${r.quote.sale ? "border-seal-line bg-seal-soft" : "border-transparent bg-nosale"}`}
        >
          <span className="sr-only">
            Months {r.start + 1} to {r.start + plan.months}:{" "}
          </span>
          <span className="block truncate text-[12.5px] font-semibold">{money(r.quote.total)}</span>
          <span className={`block truncate text-[11px] ${r.quote.sale ? "font-semibold text-seal" : "text-ink-3"}`}>{r.quote.sale ? "Sale" : "No sale"}</span>
        </li>
      ))}
    </ol>
  );
}
