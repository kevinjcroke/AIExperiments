import type { Analysis, Prepay, Quote } from "../lib/calc";
import { METHOD_LABEL, money, percent } from "../lib/format";
import type { PricingSheet, Term } from "../lib/pricing";

export function OptionsTable({ analysis, sheet }: { analysis: Analysis; sheet: PricingSheet }) {
  return (
    <section aria-labelledby="options-heading" className="flex flex-col gap-3">
      <div>
        <h2 id="options-heading" className="m-0 text-xl font-bold">
          All six options
        </h2>
        <p className="mt-1 mb-0 text-[15px] text-ink-2">
          Each term priced on its own, for {analysis.inputs.members} members. <Badge>Cheapest</Badge> is the lowest cost per month.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {sheet.terms.map((term) => {
          const inst = analysis.quotes.find((q) => q.months === term.months && q.method === "installments");
          const full = analysis.quotes.find((q) => q.months === term.months && q.method === "payInFull");
          const pp = analysis.prepays.find((p) => p.months === term.months);
          if (!inst || !full || !pp) return null;
          return <TermCard key={term.months} term={term} inst={inst} full={full} pp={pp} cheapest={analysis.cheapest} savingsRate={analysis.inputs.savingsRate} />;
        })}
      </div>
    </section>
  );
}

function Badge({ children }: { children: string }) {
  return <span className="inline-block rounded-full bg-seal px-2 py-0.5 align-[1px] text-[11px] font-bold tracking-wide text-white uppercase">{children}</span>;
}

interface Row {
  label: string;
  value: (q: Quote) => string;
  sub?: (q: Quote) => string | null;
  strong?: boolean;
}

const ROWS: Row[] = [
  { label: "Due today", value: (q) => money(q.dueToday) },
  { label: "Monthly payment", value: (q) => (q.monthly ? money(q.monthly) : "None"), sub: (q) => (q.monthlyPayments ? `× ${q.monthlyPayments} months` : null) },
  { label: "Total cost", value: (q) => money(q.total), strong: true },
  { label: "Per month", value: (q) => money(q.perMonth) },
  { label: "Per member a month", value: (q) => money(q.perMemberPerMonth) },
];

function TermCard({ term, inst, full, pp, cheapest, savingsRate }: { term: Term; inst: Quote; full: Quote; pp: Prepay; cheapest: Quote; savingsRate: number | null }) {
  const cols = [inst, full];
  const isCheapest = (q: Quote) => q.months === cheapest.months && q.method === cheapest.method;
  const hasCheapest = cols.some(isCheapest);
  const cell = (q: Quote) => (isCheapest(q) ? "bg-seal-soft" : "");

  return (
    <article className={`flex flex-col overflow-hidden rounded-card border bg-card shadow-card ${hasCheapest ? "border-seal-line" : "border-line"}`}>
      <header className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
        <h3 className="m-0 text-lg font-bold">{term.label}</h3>
        {inst.saleDiscount > 0 && (
          <span className="tabular rounded-full border border-seal-line px-2 py-0.5 text-[12px] font-semibold text-seal">Sale −{money(inst.saleDiscount)}</span>
        )}
      </header>

      <table className="tabular w-full border-collapse text-[15px]">
        <caption className="sr-only">
          {term.label}: paying monthly vs paying in full{hasCheapest ? `. ${METHOD_LABEL[cheapest.method]} is the cheapest of all six options per month.` : ""}
        </caption>
        <thead>
          <tr>
            <td />
            {cols.map((q) => (
              <th key={q.method} scope="col" className={`px-3 pt-2 pb-2 text-right align-bottom text-[13px] font-semibold text-ink-2 ${cell(q)} ${isCheapest(q) ? "rounded-t-[10px]" : ""}`}>
                {isCheapest(q) && (
                  <span className="mb-1 block">
                    <Badge>Cheapest</Badge>
                  </span>
                )}
                {METHOD_LABEL[q.method]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row, i) => (
            <tr key={row.label} className={row.strong ? "text-[17px]" : ""}>
              <th scope="row" className={`py-2 pr-1 pl-4 text-left text-[14px] font-medium text-ink-2 ${i ? "border-t border-line" : ""}`}>
                {row.label}
              </th>
              {cols.map((q) => (
                <td key={q.method} className={`px-3 py-2 text-right whitespace-nowrap ${row.strong ? "font-bold" : "font-medium"} ${i ? "border-t border-line" : ""} ${cell(q)}`}>
                  {row.value(q)}
                  {row.sub?.(q) && <span className="block text-[12px] font-normal text-ink-3">{row.sub(q)}</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <AddsUp term={term} inst={inst} full={full} />
      <PrepayBox pp={pp} savingsRate={savingsRate} />
    </article>
  );
}

/** The arithmetic behind each total, so it can be checked against the dojo's sheet. */
function AddsUp({ term, inst, full }: { term: Term; inst: Quote; full: Quote }) {
  const down = inst.dueToday + inst.saleDiscount;
  return (
    <div className="tabular flex flex-col gap-1 px-4 pt-3 text-[12.5px] leading-snug text-ink-3">
      <p className="m-0">
        <span className="font-semibold text-ink-2">Monthly:</span> {money(down)} down
        {inst.saleDiscount > 0 && <> − {money(inst.saleDiscount)} sale</>} + {inst.monthlyPayments} × {money(inst.monthly)}
      </p>
      <p className="m-0">
        <span className="font-semibold text-ink-2">In full:</span> {money(full.listPrice)}
        {full.saleDiscount > 0 && <> − {money(full.saleDiscount)} sale</>} − {money(full.payInFullDiscount)} ({term.payInFullDiscountPercent}%)
      </p>
    </div>
  );
}

function PrepayBox({ pp, savingsRate }: { pp: Prepay; savingsRate: number | null }) {
  const verdict =
    pp.apr === null || savingsRate === null
      ? null
      : pp.apr > savingsRate
        ? { text: `Beats your ${percent(savingsRate)} savings`, cls: "bg-good-soft text-good" }
        : { text: `Below your ${percent(savingsRate)} savings`, cls: "bg-warn-soft text-warn" };
  return (
    <div className="mx-3 mt-3 mb-3 rounded-[12px] bg-wash px-3 py-3">
      <h4 className="m-0 text-[13px] font-bold">Paying in full vs monthly</h4>
      <dl className="tabular mt-2 mb-0 grid grid-cols-3 gap-2">
        <div>
          <dt className="text-[12px] text-ink-3">You save</dt>
          <dd className="m-0 font-semibold text-good">{money(pp.saved)}</dd>
        </div>
        <div>
          <dt className="text-[12px] text-ink-3">Extra today</dt>
          <dd className="m-0 font-semibold">{money(pp.extraToday)}</dd>
        </div>
        <div>
          <dt className="text-[12px] text-ink-3">Return (APR)</dt>
          <dd className="m-0 font-semibold">{pp.apr === null ? "n/a" : percent(pp.apr)}</dd>
        </div>
      </dl>
      {verdict ? (
        <p className={`mt-2 mb-0 inline-block rounded-full px-2 py-0.5 text-[12px] font-semibold ${verdict.cls}`}>{verdict.text}</p>
      ) : (
        savingsRate === null && <p className="mt-2 mb-0 text-[12px] text-ink-3">Add your savings rate above to compare.</p>
      )}
    </div>
  );
}
