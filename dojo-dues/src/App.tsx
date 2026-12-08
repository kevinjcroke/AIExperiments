import { useEffect, useMemo, useState } from "react";
import { RateInput, Segmented, Switch } from "./components/Controls";
import { HowItWorks } from "./components/HowItWorks";
import { OptionsTable } from "./components/OptionsTable";
import { RecommendationCard } from "./components/RecommendationCard";
import { Rolling } from "./components/Rolling";
import { analyze, HORIZONS } from "./lib/calc";
import { parseRate } from "./lib/format";
import { CURRENT_SHEET as sheet } from "./lib/pricing";
import { recommend } from "./lib/recommend";
import { loadSettings, saveSettings, type Settings } from "./lib/settings";

const MEMBER_OPTIONS = sheet.members.map((m) => ({ value: m, label: String(m) }));
const HORIZON_OPTIONS = HORIZONS.map((h) => ({ value: h, label: `${h} months` }));

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings(sheet));
  useEffect(() => saveSettings(settings), [settings]);
  const set = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));

  const { members, sale, horizon, savingsRateText } = settings;
  const rate = parseRate(savingsRateText);
  const analysis = useMemo(() => analyze(sheet, { members, sale, horizon, savingsRate: rate.rate }), [members, sale, horizon, rate.rate]);
  const rec = useMemo(() => recommend(analysis, sheet), [analysis]);

  return (
    <div className="mx-auto max-w-[1120px] px-[max(16px,env(safe-area-inset-left))] pt-6 pb-16 sm:px-6 sm:pt-10">
      <header className="flex items-center gap-3">
        <img src="./favicon.svg" alt="" className="size-11 flex-none" />
        <div>
          <h1 className="m-0 text-[26px] leading-tight font-extrabold tracking-tight sm:text-[32px]">Dojo Dues</h1>
          <p className="m-0 text-[14px] text-ink-2">
            Family membership calculator · {sheet.sale.name}, {sheet.name}, {sheet.year}
          </p>
        </div>
      </header>

      <main className="mt-6 flex flex-col gap-8">
        <section aria-label="Your family" className="grid gap-5 rounded-card border border-line bg-card p-4 shadow-card sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          <Segmented legend="Family members" options={MEMBER_OPTIONS} value={members} onChange={(m) => set({ members: m })} />
          <Switch
            label={sheet.sale.name}
            checked={sale}
            onChange={(v) => set({ sale: v })}
            hint={`Runs ${sheet.sale.when}. Renewals at other times don't get it.`}
          />
          <Segmented legend="Compare over" options={HORIZON_OPTIONS} value={horizon} onChange={(h) => set({ horizon: h })} />
          <RateInput
            label="My savings rate (optional)"
            value={savingsRateText}
            onChange={(v) => set({ savingsRateText: v })}
            error={rate.error}
            hint="What your cash earns a year, to compare with paying in full."
          />
        </section>

        <RecommendationCard analysis={analysis} rec={rec} />
        <OptionsTable analysis={analysis} sheet={sheet} />
        <Rolling analysis={analysis} sheet={sheet} />
        <HowItWorks sheet={sheet} />
      </main>
    </div>
  );
}
