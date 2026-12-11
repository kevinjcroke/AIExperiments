import { describe, expect, it } from "vitest";
import raw2026 from "../data/pricing-2026.json";
import { analyze, type Inputs } from "./calc";
import { capitalize, money, parseRate, percent, planName, termAdjective, termLength } from "./format";
import { parsePricingSheet } from "./pricing";
import { recommend } from "./recommend";
import { defaultSettings, sanitizeSettings } from "./settings";

const sheet = parsePricingSheet(raw2026);
const recRaw = (inputs: Partial<Inputs>) =>
  recommend(analyze(sheet, { members: 3, sale: true, horizon: 24, savingsRate: null, ...inputs }), sheet);
/** The recommendation with its points as plain sentences. */
const rec = (inputs: Partial<Inputs>) => {
  const r = recRaw(inputs);
  return { headline: r.headline, points: r.points.map((p) => p.text) };
};

describe("recommend", () => {
  it("picks the 2-year term paid in full over 24 months", () => {
    const r = rec({});
    expect(r.headline).toBe("Best over 24 months: one 2-year term, paid in full.");
    expect(r.points).toEqual([
      "That's $172.38 less than the next best, two 1-year terms, each paid in full ($7,485.72).",
      "Paying in full takes $6,964.04 more today than the $349.30 down payment and saves $648.96. " +
        "Skipping 23 monthly payments pays that back at 9.07% APR. Add your savings rate to compare.",
    ]);
  });

  it("explains why 6-month terms lose over 12 months even though they look cheaper", () => {
    const r = rec({ horizon: 12 });
    expect(r.headline).toBe("Best over 12 months: one 1-year term, paid in full.");
    expect(r.points[0]).toBe("That's $79.62 less than the next best, two 6-month terms, each paid in full ($3,822.48).");
    expect(r.points[2]).toBe(
      "6-month terms paid in full look cheaper per month ($305.84 vs $311.91), but renewals outside the sale season " +
        "miss the Holiday Sale, so over 12 months they cost $79.62 more.",
    );
  });

  it("points at a longer horizon when the cheapest term doesn't fit", () => {
    const r = rec({ horizon: 12, sale: false });
    expect(r.headline).toBe("Best over 12 months: one 1-year term, paid in full.");
    expect(r.points.at(-1)).toBe(
      "The 2-year term paid in full has the lowest monthly cost ($310.96), but it runs past 12 months. Switch to 24 months to weigh it.",
    );
  });

  it("tags each point so the UI can give it an icon", () => {
    expect(recRaw({ horizon: 12 }).points.map((p) => p.kind)).toEqual(["versus", "prepay", "why"]);
  });

  it("says when paying in full beats the savings rate", () => {
    expect(rec({ savingsRate: 0.04 }).points[1]).toMatch(/9\.07% APR\. That beats the 4\.00% your savings earn\.$/);
    expect(rec({ savingsRate: 0.04 }).points[0]).toMatch(/better in today's dollars than the next best, two 1-year terms/);
  });

  it("recommends paying monthly when savings earn more than prepaying returns", () => {
    const r = rec({ savingsRate: 0.12 });
    expect(r.headline).toMatch(/paid monthly\.$/);
    expect(r.points[1]).toMatch(/only returns \d+\.\d\d% APR, less than the 12\.00% your savings earn\. Keep the cash and pay monthly\.$/);
  });

  it("doesn't blame the sale when the pick misses it just as often", () => {
    // At 12% the pick is two 6-month terms paid monthly, whose renewal misses the sale too.
    const r = rec({ horizon: 12, savingsRate: 0.12 });
    expect(r.headline).toBe("Best over 12 months: two 6-month terms, paid monthly.");
    expect(r.points[2]).toBe(
      "6-month terms paid in full look cheaper per month ($305.84 vs $312.60), but counting what your savings would earn meanwhile, " +
        "over 12 months they come out $7.76 behind in today's dollars.",
    );
  });

  describe("with more than the down payment paid today", () => {
    it("compares paying in full with your bigger down payment", () => {
      expect(rec({ payToday: 100000 }).points[1]).toBe(
        "Paying in full takes $6,313.34 more today than your $1,000.00 down payment and saves $592.38. " +
          "Skipping 23 monthly payments pays that back at 9.13% APR. Add your savings rate to compare.",
      );
    });

    it("says paying in full needs less cash than paying the monthly plan off up front", () => {
      expect(rec({ payToday: 1_000_000 }).points[1]).toBe(
        "Paying in full takes $39.92 less today than paying off the monthly plan up front ($7,353.26) and saves $39.92, " +
          "because its discount covers the down payment too.",
      );
    });

    it("only counts the extra against the first term when terms repeat", () => {
      expect(rec({ payToday: 100000, savingsRate: 0.095 }).points[1]).toBe(
        "Paying in full takes $835.04 more today than your $1,000.00 down payment and saves $27.41 on the first term. " +
          "Skipping 5 monthly payments pays that back at 13.04% APR. That beats the 9.50% your savings earn.",
      );
    });

    it("weighs the extra against your savings when paying monthly is the pick", () => {
      const r = recRaw({ payToday: 100000, savingsRate: 0.12 });
      expect(r.headline).toBe("Best over 24 months: four 6-month terms, paid monthly.");
      expect(r.points.map((p) => p.kind)).toEqual(["versus", "prepay", "why"]);
      expect(r.points[1]?.text).toBe(
        "Your $644.40 extra today saves $13.15 on the first term, a return of 8.13% APR. " +
          "That's less than the 12.00% your savings earn, so pay just the down payment.",
      );
    });
  });
});

describe("format", () => {
  it("formats money to the cent", () => {
    expect(money(183504)).toBe("$1,835.04");
    expect(money(0)).toBe("$0.00");
    expect(money(-0.4)).toBe("$0.00");
    expect(money(30472.25)).toBe("$304.72");
    expect(money(1051200)).toBe("$10,512.00");
  });

  it("formats percents and terms", () => {
    expect(percent(0.109)).toBe("10.90%");
    expect([6, 12, 24].map(termAdjective)).toEqual(["6-month", "1-year", "2-year"]);
    expect([1, 6, 12, 24].map(termLength)).toEqual(["1 month", "6 months", "1 year", "2 years"]);
    expect(capitalize("6-month")).toBe("6-month");
    expect(capitalize("one")).toBe("One");
  });

  it("names plans", () => {
    const r = (n: number) => new Array(n).fill(null);
    expect(planName({ months: 24, method: "payInFull", renewals: r(1) })).toBe("one 2-year term, paid in full");
    expect(planName({ months: 12, method: "payInFull", renewals: r(2) })).toBe("two 1-year terms, each paid in full");
    expect(planName({ months: 6, method: "installments", renewals: r(4) })).toBe("four 6-month terms, paid monthly");
  });

  it("parses the savings rate box", () => {
    expect(parseRate("")).toEqual({ rate: null, error: null });
    expect(parseRate("  ")).toEqual({ rate: null, error: null });
    expect(parseRate("4").rate).toBeCloseTo(0.04, 12);
    expect(parseRate("4.5%").rate).toBeCloseTo(0.045, 12);
    expect(parseRate(" .5 ").rate).toBeCloseTo(0.005, 12);
    expect(parseRate("0").rate).toBe(0);
    expect(parseRate("abc").error).toBeTruthy();
    expect(parseRate("-3").error).toBeTruthy();
    expect(parseRate("150").error).toBeTruthy();
  });
});

describe("settings", () => {
  it("falls back to defaults for anything bad in storage", () => {
    const d = defaultSettings(sheet);
    expect(d).toEqual({ members: 3, sale: true, horizon: 12, savingsRateText: "", payToday: null });
    expect(sanitizeSettings(null, sheet)).toEqual(d);
    expect(sanitizeSettings({ members: 7, sale: "yes", horizon: 18, savingsRateText: 4, payToday: "500" }, sheet)).toEqual(d);
    expect(sanitizeSettings({ members: 5, sale: false, horizon: 24, savingsRateText: "4.25", payToday: 120000 }, sheet)).toEqual({
      members: 5,
      sale: false,
      horizon: 24,
      savingsRateText: "4.25",
      payToday: 120000,
    });
  });

  it("only remembers a sensible amount of cash for today", () => {
    const payToday = (v: unknown) => sanitizeSettings({ payToday: v }, sheet).payToday;
    expect(payToday(50000)).toBe(50000);
    for (const bad of [0, -100, 12.5, Number.NaN, Infinity, 1e9, null, "50000"]) expect(payToday(bad)).toBeNull();
  });
});
