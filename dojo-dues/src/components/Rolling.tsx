import { Check } from "lucide-react";
import { HORIZONS, type Analysis, type RollingPlan } from "../lib/calc";
import { capitalize, money, percent, planName, termAdjective } from "../lib/format";
import type { PricingSheet } from "../lib/pricing";
import { sectionTitle, SlantBadge } from "./Brand";

export function Rolling({ analysis, sheet }: { analysis: Analysis; sheet: PricingSheet }) {
  const { horizon, sale, savingsRate } = analysis.inputs;
  const discounted = savingsRate !== null && savingsRate > 0;

  return (
    <section aria-labelledby="rolling-heading" className="flex min-w-0 flex-col gap-3">
      <div className="flex min-h-11 flex-col justify-center gap-1.5">
        <h2 id="rolling-heading" className={sectionTitle}>
          Covering {horizon} months
        </h2>
        <p className="m-0 text-[13px] leading-[18px] text-ink-2">
          The same term bought back to back, {discounted ? `ranked in today's dollars at your ${percent(savingsRate)} savings rate` : "cheapest first"}.{" "}
          {sale ? `Renewals get the ${sheet.sale.name} only if they start ${sheet.sale.when}.` : "With the sale off, no term gets it."}
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs leading-4 text-ink-2" aria-hidden="true">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-[18px] rounded-[3px] bg-stripe/22 shadow-[inset_3px_0_0_#ff3b44]" />
            {sheet.sale.name}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-[18px] rounded-[3px] bg-surface-3" />
            No sale
          </span>
        </div>
      </div>

      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {analysis.ranked.map((r, i) => {
          const best = i === 0;
          return (
            <li
              key={`${r.plan.months}-${r.plan.method}`}
              className={`flex flex-col gap-2.5 rounded-md border-[1.5px] bg-[#17191d] px-3.5 pt-3 pb-3 ${
                best ? "border-pass/70 shadow-[0_0_0_1px_rgb(54_209_126/0.3),0_0_28px_-8px_rgb(54_209_126/0.55)]" : "border-line-strong"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="m-0 flex min-w-0 flex-col items-start gap-1.5 font-display text-[17px] leading-[1.1] font-bold tracking-[0.04em] uppercase">
                  {best && (
                    <SlantBadge shine>
                      <Check className="size-3" strokeWidth={3.2} aria-hidden="true" />
                      Best
                    </SlantBadge>
                  )}
                  {capitalize(planName(r.plan))}
                </p>
                <span className={`flex-none font-display text-2xl leading-none font-extrabold tabular ${best ? "text-pass-text" : ""}`}>{money(r.plan.total)}</span>
              </div>
              <Timeline plan={r.plan} />
              <div className="flex items-baseline justify-between gap-3 text-xs text-ink-3 tabular">
                <span>
                  {money(r.plan.perMonth)}/mo{discounted && <> · {money(r.presentValue)} in today&rsquo;s $</>}
                </span>
                <span className={`font-display text-sm font-bold tracking-[0.08em] whitespace-nowrap uppercase ${best ? "text-pass" : "text-ink-2"}`}>
                  {best ? "Lowest" : `+${money(r.behindBest)}`}
                </span>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-1 text-xs leading-[17px] text-ink-3">
        {analysis.outsideHorizon.map((m) => {
          const fits = HORIZONS.find((h) => h >= m && h % m === 0);
          return (
            <p key={m} className="m-0">
              The {termAdjective(m)} term doesn&rsquo;t fit in {horizon} months.{fits && fits !== horizon ? ` Switch to ${fits} months to include it.` : ""}
            </p>
          );
        })}
        {analysis.extras.some((e) => e.extraToday > 0) && (
          <p className="m-0">Extra cash today only goes to the first term. Renewals start from the dojo&rsquo;s down payment.</p>
        )}
        <p className="m-0">Renewals are priced from the {sheet.year} sheet. If prices go up, the longer terms come out further ahead.</p>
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
          className={`min-w-0 flex-1 rounded-[6px] px-1 py-1 text-center tabular min-[400px]:px-1.5 ${r.quote.sale ? "bg-stripe/22 shadow-[inset_3px_0_0_#ff3b44]" : "bg-surface-3"}`}
        >
          <span className="sr-only">
            Months {r.start + 1} to {r.start + plan.months}:{" "}
          </span>
          <span className="block truncate text-[11px] font-semibold min-[400px]:text-xs">{money(r.quote.total)}</span>
          <span className={`block truncate font-display text-[11px] font-bold tracking-[0.1em] uppercase ${r.quote.sale ? "text-stripe-text" : "text-ink-3"}`}>
            {r.quote.sale ? "Sale" : "No sale"}
          </span>
        </li>
      ))}
    </ol>
  );
}
