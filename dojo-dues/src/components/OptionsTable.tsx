import { Check, Tag } from "lucide-react";
import type { Analysis, Prepay, Quote } from "../lib/calc";
import { METHOD_LABEL, money, percent } from "../lib/format";
import type { PricingSheet, Term } from "../lib/pricing";
import { eyebrow, sectionTitle, SlantBadge } from "./Brand";

export function OptionsTable({ analysis, sheet }: { analysis: Analysis; sheet: PricingSheet }) {
  return (
    <section aria-labelledby="options-heading" className="flex min-w-0 flex-col gap-3">
      <div className="flex min-h-11 flex-col justify-center gap-1.5">
        <h2 id="options-heading" className={sectionTitle}>
          All six options
        </h2>
        <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-[18px] text-ink-2">
          Each term priced on its own, for {analysis.inputs.members} members.
          <span className="inline-flex items-center gap-1.5">
            <SlantBadge>
              <Check className="size-3" strokeWidth={3.2} aria-hidden="true" />
              Cheapest
            </SlantBadge>
            lowest cost per month
          </span>
        </p>
      </div>
      <div className="flex flex-col gap-3 min-[960px]:gap-4">
        {sheet.terms.map((term, i) => {
          const inst = analysis.quotes.find((q) => q.months === term.months && q.method === "installments");
          const full = analysis.quotes.find((q) => q.months === term.months && q.method === "payInFull");
          const pp = analysis.prepays.find((p) => p.months === term.months);
          const extra = analysis.extras.find((p) => p.months === term.months);
          if (!inst || !full || !pp || !extra) return null;
          return (
            <TermCard
              key={term.months}
              n={String(i + 1).padStart(2, "0")}
              term={term}
              inst={inst}
              full={full}
              pp={pp}
              extra={extra}
              cheapest={analysis.cheapest}
              savingsRate={analysis.inputs.savingsRate}
            />
          );
        })}
      </div>
    </section>
  );
}

interface Row {
  label: string;
  value: (q: Quote) => string;
  /** Small lines under the value. */
  sub?: (q: Quote) => string[];
  total?: boolean;
}

const ROWS: Row[] = [
  { label: "Due today", value: (q) => money(q.dueToday), sub: (q) => (q.extraToday > 0 ? [`+${money(q.extraToday)} extra`] : []) },
  {
    label: "Monthly payment",
    value: (q) => (q.monthlyPayments ? money(q.monthly) : "None"),
    sub: (q) =>
      q.monthlyPayments
        ? [`× ${q.monthlyPayments} months`, ...(q.lastMonthly !== q.monthly ? [`last ${money(q.lastMonthly)}`] : [])]
        : q.extraToday > 0
          ? ["paid off today"]
          : [],
  },
  { label: "Total cost", value: (q) => money(q.total), total: true },
  { label: "Per month", value: (q) => money(q.perMonth) },
  { label: "Per member / mo", value: (q) => money(q.perMemberPerMonth) },
];

function TermCard({
  n,
  term,
  inst,
  full,
  pp,
  extra,
  cheapest,
  savingsRate,
}: {
  n: string;
  term: Term;
  inst: Quote;
  full: Quote;
  pp: Prepay;
  extra: Prepay;
  cheapest: Quote;
  savingsRate: number | null;
}) {
  const cols = [inst, full];
  const isCheapest = (q: Quote) => q.months === cheapest.months && q.method === cheapest.method;
  const hasCheapest = cols.some(isCheapest);
  const tint = (q: Quote) => (isCheapest(q) ? "bg-pass/10" : "");

  return (
    <article
      aria-labelledby={`term-${term.months}`}
      className={`relative flex flex-col gap-3 overflow-hidden rounded-md border-[1.5px] bg-[#17191d] px-4 pt-4 pb-3.5 ${
        hasCheapest ? "border-pass/70 shadow-[0_0_0_1px_rgb(54_209_126/0.3),0_0_28px_-8px_rgb(54_209_126/0.55)]" : "border-line-strong"
      }`}
    >
      <div aria-hidden="true" className="hatch-corner" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span aria-hidden="true" className="font-display text-2xl leading-none font-extrabold text-stripe-text italic">
            {n}
          </span>
          <div className="flex min-w-0 flex-col gap-[3px]">
            <h3 id={`term-${term.months}`} className="m-0 font-display text-[21px] leading-none font-bold tracking-[0.05em] uppercase">
              {term.label}
            </h3>
            <span className="text-xs leading-4 text-ink-3">
              {term.payInFullDiscountPercent}% off paid in full
            </span>
          </div>
        </div>
        {inst.saleDiscount > 0 && (
          <span className="inline-flex h-8 flex-none items-center gap-1.5 rounded-full border-[1.5px] border-stripe-hot/80 bg-stripe/12 pr-3 pl-2.5 font-display text-sm font-extrabold tracking-[0.08em] text-stripe-text uppercase tabular">
            <Tag className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
            Sale −{money(inst.saleDiscount)}
          </span>
        )}
      </div>

      <div className="relative grid gap-3 min-[1100px]:grid-cols-[minmax(0,1fr)_256px]">
        <div className="flex min-w-0 flex-col gap-2.5">
          <div className="overflow-clip rounded-[12px] border border-line bg-cell tabular">
            <table className="w-full border-collapse text-[14px] min-[400px]:text-[15px]">
              <caption className="sr-only">
                {term.label}: paying monthly vs paying in full{hasCheapest ? `. ${METHOD_LABEL[cheapest.method]} is the cheapest of all six options per month.` : ""}
              </caption>
              <thead className="bg-surface-2">
                <tr>
                  <td />
                  {cols.map((q) => (
                    <th
                      key={q.method}
                      scope="col"
                      className={`px-2 pt-2.5 pb-2 text-right align-bottom min-[420px]:px-3 font-display text-[13px] leading-4 font-bold tracking-[0.12em] uppercase min-[420px]:whitespace-nowrap ${
                        isCheapest(q) ? "bg-pass/15 text-pass-text" : ""
                      }`}
                    >
                      {isCheapest(q) && (
                        <span className="mb-1.5 flex justify-end">
                          <SlantBadge>
                            <Check className="size-3" strokeWidth={3.2} aria-hidden="true" />
                            Cheapest
                          </SlantBadge>
                        </span>
                      )}
                      {METHOD_LABEL[q.method]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.label} className="border-t border-line">
                    <th scope="row" className="py-2 pr-1 pl-3 text-left text-[13px] leading-4 font-medium text-ink-2">
                      {row.label}
                    </th>
                    {cols.map((q) => (
                      <td
                        key={q.method}
                        className={`px-2 py-2 text-right whitespace-nowrap min-[420px]:px-3 ${row.total ? "font-display text-[18px] leading-none font-extrabold min-[400px]:text-[20px] min-[440px]:text-[22px]" : "font-medium"} ${tint(q)} ${
                          row.total && isCheapest(q) ? "text-pass-text" : ""
                        }`}
                      >
                        {row.value(q)}
                        {row.sub?.(q).map((line) => (
                          <span key={line} className="block text-[11px] font-normal text-ink-3">
                            {line}
                          </span>
                        ))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AddsUp term={term} inst={inst} full={full} extra={extra} />
        </div>
        <PrepayBox pp={pp} savingsRate={savingsRate} />
      </div>
    </article>
  );
}

/** The arithmetic behind each total, so it can be checked against the dojo's sheet. */
function AddsUp({ term, inst, full, extra }: { term: Term; inst: Quote; full: Quote; extra: Prepay }) {
  const down = inst.minDueToday + inst.saleDiscount;
  const payments = inst.months - 1;
  // The dojo's monthly payment: the list price is the down payment plus that many of them.
  const sheetMonthly = payments ? (inst.listPrice - down) / payments : 0;
  const pct = term.payInFullDiscountPercent;
  let leaving = "";
  if (inst.monthlyPayments) {
    leaving =
      inst.lastMonthly === inst.monthly
        ? `${inst.monthlyPayments} × ${money(inst.monthly)}`
        : `${inst.monthlyPayments - 1} × ${money(inst.monthly)} + ${money(inst.lastMonthly)}`;
  }
  return (
    <div className="flex flex-col gap-0.5 px-0.5 text-xs leading-[17px] text-ink-3 tabular">
      <p className="m-0">
        <span className="font-semibold text-ink-2">Monthly:</span> {money(down)} down
        {inst.saleDiscount > 0 && <> − {money(inst.saleDiscount)} sale</>} + {payments} × {money(sheetMonthly)}
      </p>
      {inst.extraToday > 0 && (
        <p className="m-0">
          <span className="font-semibold text-ink-2">Extra:</span> {money(inst.extraToday)} today clears{" "}
          {inst.monthlyPayments ? (
            <>
              {money(inst.extraToday + inst.extraDiscount)} of that ({pct}% off), leaving {leaving}
            </>
          ) : (
            <>
              all {payments} monthly payments ({pct}% off)
            </>
          )}
          .{extra.apr !== null && <> Return on the extra: {percent(extra.apr)} APR.</>}
        </p>
      )}
      <p className="m-0">
        <span className="font-semibold text-ink-2">In full:</span> {money(full.listPrice)}
        {full.saleDiscount > 0 && <> − {money(full.saleDiscount)} sale</>} − {money(full.payInFullDiscount)} ({pct}%)
      </p>
    </div>
  );
}

function PrepayBox({ pp, savingsRate }: { pp: Prepay; savingsRate: number | null }) {
  // Pay enough today on the monthly plan and paying in full needs no more cash, yet still costs less.
  const less = pp.extraToday < 0;
  const tiles = [
    { label: "You save", value: money(pp.saved), cls: "text-pass-text" },
    less
      ? { label: "Less today", value: money(-pp.extraToday), cls: "text-pass-text" }
      : { label: "Extra today", value: pp.extraToday > 0 ? money(pp.extraToday) : "None", cls: "" },
    { label: "Return (APR)", value: pp.apr === null ? "n/a" : percent(pp.apr), cls: "" },
  ];
  const beats = pp.apr !== null && savingsRate !== null && pp.apr > savingsRate;
  return (
    <div className="flex min-w-0 flex-col gap-2.5 self-start rounded-sm border border-line bg-black/30 p-3 max-[1099px]:w-full">
      <h4 className={`m-0 ${eyebrow} text-ink-2`}>Paying in full vs monthly</h4>
      <dl className="m-0 grid grid-cols-1 gap-1.5 min-[440px]:grid-cols-3 min-[440px]:gap-2 min-[1100px]:grid-cols-1 min-[1100px]:gap-1.5">
        {tiles.map((t) => (
          <div
            key={t.label}
            className="flex min-w-0 flex-row items-baseline justify-between gap-2 min-[440px]:flex-col min-[440px]:items-start min-[440px]:justify-start min-[440px]:gap-1 min-[1100px]:flex-row min-[1100px]:items-baseline min-[1100px]:justify-between"
          >
            <dt className="font-display text-xs font-bold tracking-[0.12em] whitespace-nowrap text-ink-3 uppercase">{t.label}</dt>
            <dd className={`m-0 font-display text-[22px] leading-none font-extrabold tabular ${t.cls}`}>{t.value}</dd>
          </div>
        ))}
      </dl>
      {pp.apr === null ? (
        pp.saved > 0 && <p className="m-0 text-xs leading-[17px] text-ink-2">Paying in full takes no extra cash today and costs less.</p>
      ) : savingsRate !== null ? (
        <span
          className={`inline-flex items-center self-start rounded-full px-3 py-1 font-display text-sm font-extrabold tracking-[0.06em] uppercase ${
            beats ? "bg-pass/15 text-pass" : "bg-conditional/15 text-conditional"
          }`}
        >
          {beats ? "Beats" : "Below"} your {percent(savingsRate)} savings
        </span>
      ) : (
        <p className="m-0 text-xs leading-[17px] text-ink-3">Add your savings rate to compare.</p>
      )}
    </div>
  );
}
