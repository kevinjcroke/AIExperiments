import { ChevronDown } from "lucide-react";
import { termLength } from "../lib/format";
import type { PricingSheet } from "../lib/pricing";

/** The rules, collapsed by default. */
export function HowItWorks({ sheet }: { sheet: PricingSheet }) {
  const discounts = sheet.terms.map((t) => `${t.payInFullDiscountPercent}% (${termLength(t.months)})`);
  const list = discounts.length > 1 ? `${discounts.slice(0, -1).join(", ")} or ${discounts.at(-1)}` : discounts[0];
  return (
    <details className="group mx-5 mt-6 rounded-md border border-line bg-panel p-4 open:pb-5">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-display text-lg font-bold tracking-[0.12em] uppercase [&::-webkit-details-marker]:hidden">
        How it&rsquo;s calculated
        <ChevronDown className="size-5 transition group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="mt-3 grid gap-x-8 gap-y-3 text-sm leading-relaxed text-body min-[960px]:grid-cols-2">
        <div className="flex flex-col gap-3">
          <p className="m-0">
            Prices are the {sheet.sale.name} sheet, {sheet.name}, {sheet.year}.
          </p>
          <p className="m-0">
            <b className="text-ink">Paying monthly:</b> the down payment covers month 1, then a monthly payment for each month after it. The sale takes{" "}
            {sheet.sale.percentOffDownPayment}% off the down payment.
          </p>
          <p className="m-0">
            <b className="text-ink">Paying in full:</b> the original price, minus the same dollars the sale takes off the down payment, minus {list} of the original price.
          </p>
          <p className="m-0">The sale runs {sheet.sale.when}. A renewal at any other time of year doesn&rsquo;t get it.</p>
          <p className="m-0">
            <b className="text-ink">A bigger down payment:</b> paying monthly, the dojo&rsquo;s down payment is the least you can pay today, and it&rsquo;s the part the sale
            comes off. Anything you add gets the paid-in-full discount for the term and comes off the monthly payments, split evenly (the last one takes any leftover
            cents). It counts for today&rsquo;s term only. Paying the whole plan off this way still costs a little more than paying in full, because paying in full also
            takes the discount off the down payment.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <p className="m-0">
            <b className="text-ink">Return on paying in full:</b> the extra cash you pay today is paid back by the monthly payments you skip. The return is the monthly rate
            that balances the two, times 12: an APR, the same way loans are quoted. It doesn&rsquo;t change with the sale, because the sale takes the same dollars off both
            ways of paying.
          </p>
          <p className="m-0">
            <b className="text-ink">Your savings rate</b> is treated the same way (an APR, compounded monthly). Banks usually quote APY, which reads a little higher: 4.00% APR is
            about 4.07% APY. With a savings rate, plans are also ranked in today&rsquo;s dollars, because money you pay later can earn interest in the meantime.
          </p>
          <p className="m-0">Interest on savings is usually taxable. Money saved by paying in full isn&rsquo;t, so paying in full does a little better than the two rates suggest.</p>
          <p className="m-0 text-ink-3">Check the final numbers with the front desk before you pay.</p>
        </div>
      </div>
    </details>
  );
}
