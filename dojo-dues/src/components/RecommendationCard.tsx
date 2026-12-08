import type { Analysis } from "../lib/calc";
import { money, percent } from "../lib/format";
import type { Recommendation } from "../lib/recommend";

export function RecommendationCard({ analysis, rec }: { analysis: Analysis; rec: Recommendation }) {
  const best = analysis.ranked[0];
  const { horizon, savingsRate, members } = analysis.inputs;
  const stats = best
    ? [
        { label: `Total over ${horizon} months`, value: money(best.plan.total) },
        { label: "Per month", value: money(best.plan.perMonth) },
        { label: `Per member a month (${members})`, value: money(best.plan.perMemberPerMonth) },
        ...(savingsRate ? [{ label: `In today's dollars at ${percent(savingsRate)}`, value: money(best.presentValue) }] : []),
      ]
    : [];

  return (
    <section aria-labelledby="rec-heading" className="rounded-card bg-ink p-5 text-paper shadow-card sm:p-7">
      <p className="m-0 text-xs font-bold tracking-[0.2em] text-seal-light uppercase">Recommendation</p>
      <h2 id="rec-heading" aria-live="polite" className="mt-2 mb-0 text-[22px] leading-tight font-bold text-balance sm:text-[28px]">
        {rec.headline}
      </h2>
      {stats.length > 0 && (
        <dl className={`mt-5 mb-0 grid grid-cols-2 gap-x-4 gap-y-4 ${stats.length > 3 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
          {stats.map((s, i) => (
            <div key={s.label} className={i === 0 ? "col-span-2 sm:col-span-1" : undefined}>
              <dt className="text-[13px] text-[#d6cfc4]">{s.label}</dt>
              <dd className={`tabular m-0 font-bold ${i === 0 ? "text-[30px] leading-tight" : "text-xl"}`}>{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {rec.points.length > 0 && (
        <div className="mt-5 flex flex-col gap-2.5 border-t border-white/15 pt-4 text-[15px] leading-relaxed text-[#ece6dc]">
          {rec.points.map((p) => (
            <p key={p} className="m-0">
              {p}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
