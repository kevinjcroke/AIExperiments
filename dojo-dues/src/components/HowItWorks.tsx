import { termLength } from "../lib/format";
import type { PricingSheet } from "../lib/pricing";

export function HowItWorks({ sheet }: { sheet: PricingSheet }) {
  const discounts = sheet.terms.map((t) => `${t.payInFullDiscountPercent}% (${termLength(t.months)})`);
  const list = discounts.length > 1 ? `${discounts.slice(0, -1).join(", ")} or ${discounts.at(-1)}` : discounts[0];
  return (
    <details className="group rounded-card border border-line bg-card px-4 py-3 shadow-card sm:px-5">
      <summary className="cursor-pointer py-1 text-[15px] font-semibold">How it's calculated</summary>
      <ul className="mt-2 mb-1 flex list-disc flex-col gap-2 pl-5 text-[14px] leading-relaxed text-ink-2">
        <li>
          Prices are the {sheet.sale.name} sheet, {sheet.name}, {sheet.year}.
        </li>
        <li>
          <strong className="text-ink">Paying monthly:</strong> the down payment covers month 1, then a monthly payment for each month after it. The sale takes{" "}
          {sheet.sale.percentOffDownPayment}% off the down payment.
        </li>
        <li>
          <strong className="text-ink">Paying in full:</strong> the original price, minus the same dollars the sale takes off the down payment, minus {list} of the original price.
        </li>
        <li>
          The sale runs {sheet.sale.when}. A renewal at any other time of year doesn't get it.
        </li>
        <li>
          <strong className="text-ink">Return on paying in full:</strong> the extra cash you pay today is paid back by the monthly payments you skip. The return is the monthly
          rate that balances the two, times 12: an APR, the same way loans are quoted. It doesn't change with the sale, because the sale takes the same dollars off both ways of paying.
        </li>
        <li>
          <strong className="text-ink">Your savings rate</strong> is treated the same way (an APR, compounded monthly). Banks usually quote APY, which reads a little higher: 4.00%
          APR is about 4.07% APY. With a savings rate, plans are also ranked in today's dollars, because money you pay later can earn interest in the meantime.
        </li>
        <li>Interest on savings is usually taxable. Money saved by paying in full isn't, so paying in full does a little better than the two rates suggest.</li>
        <li>Check the final numbers with the front desk before you pay.</li>
      </ul>
    </details>
  );
}
