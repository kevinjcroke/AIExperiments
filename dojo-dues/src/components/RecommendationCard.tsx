import { Check, Info, Percent, TrendingDown } from "lucide-react";
import type { Analysis } from "../lib/calc";
import { capitalize, money, percent, planName } from "../lib/format";
import type { PointKind, Recommendation } from "../lib/recommend";
import { Corners, eyebrow, SlantBadge } from "./Brand";

const ICON: Record<PointKind, typeof Info> = { versus: TrendingDown, prepay: Percent, why: Info };

export function RecommendationCard({ analysis, rec }: { analysis: Analysis; rec: Recommendation }) {
  const best = analysis.ranked[0];
  const { horizon, savingsRate, members } = analysis.inputs;
  const tiles = best
    ? [
        { label: "Per month", value: money(best.plan.perMonth), spoken: "Per month" },
        { label: "Member / mo", value: money(best.plan.perMemberPerMonth), spoken: `Per member a month, ${members} members` },
        ...(savingsRate
          ? [{ label: "In today's $", value: money(best.presentValue), spoken: `In today's dollars at your ${percent(savingsRate)} savings rate` }]
          : []),
      ]
    : [];

  return (
    <section
      aria-labelledby="rec-heading"
      className="relative flex min-w-0 flex-col gap-4 rounded-lg border border-line px-4 pt-12 pb-5"
      style={{ background: "radial-gradient(90% 70% at 50% 0%, rgb(255 255 255 / 0.07), transparent 70%), var(--color-hero)" }}
    >
      <Corners />
      <span className="absolute top-3.5 left-1/2 inline-flex h-[22px] -translate-x-1/2 items-center gap-[7px] rounded-xs border border-line-strong bg-surface-2 px-2.5 font-display text-xs font-bold tracking-[0.2em] whitespace-nowrap uppercase">
        <span aria-hidden="true" className="size-[7px] rounded-full bg-pass" />
        Recommendation
      </span>
      {/* The whole verdict in one sentence, announced when the inputs change it. */}
      <p className="sr-only" aria-live="polite">
        {rec.headline}
      </p>

      {best ? (
        <>
          <div className="flex flex-col items-center gap-2 text-center">
            <span className={`${eyebrow} text-pass`}>Best over {horizon} months</span>
            <h2 id="rec-heading" className="m-0 font-display text-[30px] leading-[0.95] font-extrabold text-balance uppercase italic">
              {capitalize(planName(best.plan))}
            </h2>
            <div className="mt-2 flex flex-col items-center">
              <span className="font-display text-[60px] leading-[0.9] font-extrabold tracking-[-0.01em] tabular">{money(best.plan.total)}</span>
              <span className="mt-1 font-display text-[15px] font-bold tracking-[0.12em] text-ink-2 uppercase">Total over {horizon} months</span>
            </div>
            <SlantBadge shine className="mt-1">
              <Check className="size-3.5" strokeWidth={3.2} aria-hidden="true" />
              Lowest {savingsRate ? "in today's dollars" : "total"}
            </SlantBadge>
          </div>

          <dl className={`m-0 grid grid-cols-2 gap-2 ${tiles.length > 2 ? "min-[400px]:grid-cols-3" : ""}`}>
            {tiles.map((t, i) => (
              <div
                key={t.label}
                className={`flex min-w-0 flex-col gap-1 rounded-sm border border-line bg-black/30 px-2.5 py-2.5 min-[420px]:px-3 ${i === 2 ? "col-span-2 min-[400px]:col-span-1" : ""}`}
              >
                <dt className="font-display text-xs font-bold tracking-[0.14em] whitespace-nowrap text-ink-2 uppercase">
                  <span aria-hidden="true">{t.label}</span>
                  <span className="sr-only">{t.spoken}</span>
                </dt>
                <dd className={`m-0 font-display leading-none font-extrabold tabular ${tiles.length > 2 ? "text-[20px] min-[420px]:text-[24px]" : "text-[24px]"}`}>{t.value}</dd>
              </div>
            ))}
          </dl>

          {rec.points.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-3 rounded-md border border-line-strong bg-[#16181c] p-3.5">
              {rec.points.map((p) => {
                const Icon = ICON[p.kind];
                return (
                  <li key={p.text} className="flex items-start gap-3">
                    <Icon className={`mt-0.5 size-[18px] flex-none ${p.kind === "why" ? "text-conditional" : "text-pass"}`} strokeWidth={2.4} aria-hidden="true" />
                    <p className="m-0 text-sm leading-5 text-pretty text-body">{p.text}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      ) : (
        <h2 id="rec-heading" className="m-0 text-center font-display text-2xl font-extrabold uppercase">
          {rec.headline}
        </h2>
      )}
    </section>
  );
}
