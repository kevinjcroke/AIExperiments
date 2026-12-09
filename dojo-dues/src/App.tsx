import { useEffect, useMemo, useState } from "react";
import { FamilyBelt, Wordmark } from "./components/Brand";
import { RateInput, Segmented, Switch } from "./components/Controls";
import { HowItWorks } from "./components/HowItWorks";
import { OptionsTable } from "./components/OptionsTable";
import { PayToday } from "./components/PayToday";
import { RecommendationCard } from "./components/RecommendationCard";
import { Rolling } from "./components/Rolling";
import { analyze, HORIZONS, payTodayRange, payTodayStops } from "./lib/calc";
import { parseRate } from "./lib/format";
import { CURRENT_SHEET as sheet } from "./lib/pricing";
import { recommend } from "./lib/recommend";
import { loadSettings, saveSettings, type Settings } from "./lib/settings";

const MEMBER_OPTIONS = sheet.members.map((m) => ({ value: m, label: String(m), spoken: `${m} members` }));
const HORIZON_OPTIONS = HORIZONS.map((h) => ({ value: h, label: `${h} mo`, spoken: `${h} months` }));

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings(sheet));
  useEffect(() => saveSettings(settings), [settings]);
  const set = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));

  const { members, sale, horizon, savingsRateText, payToday } = settings;
  const rate = parseRate(savingsRateText);
  const stops = useMemo(() => payTodayStops(payTodayRange(sheet, members, sale)), [members, sale]);
  const analysis = useMemo(
    () => analyze(sheet, { members, sale, horizon, savingsRate: rate.rate, payToday }),
    [members, sale, horizon, rate.rate, payToday],
  );
  const rec = useMemo(() => recommend(analysis, sheet), [analysis]);

  return (
    <div className="min-h-dvh pb-8">
      <div className="mx-auto max-w-[1440px]">
        <header className="flex flex-col gap-3.5 pt-[env(safe-area-inset-top)]">
          <FamilyBelt className="h-3" />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5">
            <h1 className="m-0">
              <Wordmark />
              <span className="sr-only">: family membership calculator</span>
            </h1>
            <p className="m-0 font-display text-sm font-bold tracking-[0.14em] text-ink-2 uppercase">
              {sheet.sale.name} <span className="text-stripe-text">·</span> {sheet.name} <span className="text-stripe-text">·</span> {sheet.year}
            </p>
          </div>

          <section
            aria-label="Your family"
            className="mx-5 grid grid-cols-2 gap-x-3 gap-y-4 rounded-md border border-line bg-panel px-3.5 py-3.5 min-[960px]:grid-cols-4 min-[960px]:gap-x-5 min-[960px]:px-4"
          >
            <Segmented legend="Members" options={MEMBER_OPTIONS} value={members} onChange={(m) => set({ members: m })} />
            <Segmented legend="Compare over" options={HORIZON_OPTIONS} value={horizon} onChange={(h) => set({ horizon: h })} />
            <div className="col-span-2 min-[520px]:col-span-1">
              <Switch label={sheet.sale.name} checked={sale} onChange={(v) => set({ sale: v })} hint={`Runs ${sheet.sale.when}. Renewals at other times don't get it.`} />
            </div>
            <div className="col-span-2 min-[520px]:col-span-1">
              <RateInput
                label="My savings rate"
                value={savingsRateText}
                onChange={(v) => set({ savingsRateText: v })}
                error={rate.error}
                hint="Optional. What your cash earns a year, to compare with paying in full."
              />
            </div>
            <PayToday
              sheet={sheet}
              sale={sale}
              stops={stops}
              value={payToday}
              onChange={(v) => set({ payToday: v })}
              quotes={analysis.quotes.filter((q) => q.method === "installments")}
            />
          </section>
        </header>

        {/*
          Phones: recommendation, all six options, then the rolling comparison.
          960px and up: recommendation and rolling comparison on the left, the six options on the right.
          The DOM follows the phone order so screen readers and keyboard focus match it too.
        */}
        <main className="grid grid-cols-1 gap-6 px-5 pt-5 min-[960px]:grid-cols-[420px_minmax(0,1fr)] min-[960px]:grid-rows-[auto_1fr] min-[960px]:items-start min-[960px]:gap-x-8">
          <div className="min-w-0 min-[960px]:col-start-1 min-[960px]:row-start-1">
            <RecommendationCard analysis={analysis} rec={rec} />
          </div>
          <div className="min-w-0 min-[960px]:col-start-2 min-[960px]:row-span-2 min-[960px]:row-start-1">
            <OptionsTable analysis={analysis} sheet={sheet} />
          </div>
          <div className="min-w-0 min-[960px]:col-start-1 min-[960px]:row-start-2">
            <Rolling analysis={analysis} sheet={sheet} />
          </div>
        </main>

        <HowItWorks sheet={sheet} />

        <footer className="mx-5 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-surface-3 pt-4">
          <p className="m-0 text-xs leading-[17px] text-ink-3">Saved on this device. No account, no sign-in.</p>
          <p className="m-0 text-xs leading-[17px] text-ink-3">Check the final numbers with the front desk before you pay.</p>
        </footer>
      </div>
    </div>
  );
}
