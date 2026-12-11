import { useId } from "react";
import { nearestStop, type Quote } from "../lib/calc";
import { money, termLength } from "../lib/format";
import type { PricingSheet } from "../lib/pricing";
import { hintText, label, Stepper } from "./Controls";

/**
 * Cash paid today on the monthly plans. The far left is the dojo's down payment; each stop to the
 * right pays more today and lowers the monthly payments, until the longest term is paid off.
 */
export function PayToday({
  sheet,
  sale,
  stops,
  value,
  onChange,
  quotes,
}: {
  sheet: PricingSheet;
  sale: boolean;
  /** Where the slider stops, in cents, from payTodayStops. */
  stops: readonly number[];
  /** Cents, or null for just the down payment. */
  value: number | null;
  onChange: (v: number | null) => void;
  /** The monthly-plan quote for each term at this amount. */
  quotes: readonly Quote[];
}) {
  const id = useId();
  const last = stops.length - 1;
  const index = nearestStop(stops, value);
  const min = stops[0] ?? 0;
  const max = stops[last] ?? min;
  const atMin = value === null || value <= min;
  const shown = atMin ? min : Math.min(value, max);
  const pct = last > 0 ? (index / last) * 100 : 0;
  const set = (i: number) => {
    const j = Math.min(Math.max(i, 0), last);
    onChange(j === 0 ? null : (stops[j] ?? null));
  };

  const discounts = sheet.terms.map((t) => `${t.payInFullDiscountPercent}%`);
  const discountList = discounts.length > 1 ? `${discounts.slice(0, -1).join(", ")} or ${discounts.at(-1)}` : discounts[0];

  return (
    <div className="col-span-full grid gap-x-6 gap-y-3 border-t border-line pt-4 min-[960px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-end justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor={id} className={label}>
              Down payment
            </label>
            <span className="text-xs leading-4 text-ink-3">Paying monthly</span>
          </div>
          <output htmlFor={id} className="font-display text-[30px] leading-none font-extrabold tabular" aria-live="off">
            {atMin ? "Minimum" : money(shown)}
          </output>
        </div>
        <div className="relative flex items-center gap-2.5">
          <Stepper dir={-1} label="Pay $50 less today" onStep={() => set(index - 1)} />
          <div className="relative h-11 min-w-0 flex-auto">
            <input
              id={id}
              type="range"
              className="range"
              min={0}
              max={last}
              step={1}
              value={index}
              aria-valuetext={atMin ? "Minimum down payment" : `${money(shown)} today`}
              aria-describedby={`${id}-hint`}
              onChange={(e) => set(Number(e.target.value))}
            />
            <div className="rail pointer-events-none absolute inset-y-0 right-3.5 left-3.5" aria-hidden="true">
              <div className="absolute top-[18px] -right-3.5 -left-3.5 h-2 rounded-full bg-[#262a31]" />
              <div className="absolute top-[18px] -left-3.5 h-2 rounded-full bg-stripe" style={{ width: `calc(${pct}% + 14px)` }} />
              <div
                className="thumb"
                style={{
                  left: `${pct}%`,
                  background: "#f4f1ec",
                  border: "4px solid var(--color-stripe)",
                  boxShadow: "0 2px 10px rgb(0 0 0 / 0.55), 0 0 0 6px rgb(219 34 43 / 0.2)",
                }}
              />
            </div>
          </div>
          <Stepper dir={1} label="Pay $50 more today" onStep={() => set(index + 1)} />
        </div>
        <div aria-hidden="true" className="mx-[54px] -mt-1.5 flex justify-between font-display text-xs font-semibold tracking-[0.14em] text-ink-3 uppercase">
          <span>&lsaquo; Minimum</span>
          <span>Pay it off &rsaquo;</span>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-2.5">
        <dl className="m-0 grid grid-cols-3 gap-2">
          {quotes.map((q) => (
            <div key={q.months} className="flex min-w-0 flex-col gap-1 rounded-sm border border-line bg-black/30 px-2 py-2 tabular min-[400px]:px-2.5">
              <dt className="font-display text-xs font-bold tracking-[0.12em] whitespace-nowrap text-ink-3 uppercase">{termLength(q.months)}</dt>
              <dd className="m-0 flex flex-col gap-1">
                <span className="font-display text-[18px] leading-none font-extrabold whitespace-nowrap min-[400px]:text-[21px]">
                  {q.monthlyPayments ? (
                    <>
                      {money(q.monthly)}
                      <span className="text-xs font-bold text-ink-3">/mo</span>
                    </>
                  ) : (
                    "Paid off"
                  )}
                </span>
                <span className={`text-[11px] leading-[14px] min-[400px]:text-xs ${q.extraToday > 0 ? "font-semibold text-pass-text" : "text-ink-3"}`}>
                  {q.extraToday > 0 ? `saves ${money(q.extraDiscount)}` : `${money(q.dueToday)} down`}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <p id={`${id}-hint`} className={hintText}>
          The down payment is the least you can pay{sale ? `, and the ${sheet.sale.name} takes ${sheet.sale.percentOffDownPayment}% off it` : ""}. Anything more comes
          off the monthly payments at the paid-in-full discount ({discountList}, by term).
        </p>
      </div>
    </div>
  );
}
