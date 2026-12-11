import { describe, expect, it } from "vitest";
import raw2026 from "../data/pricing-2026.json";
import {
  analyze,
  cheapestPerMonth,
  extraAll,
  irr,
  nearestStop,
  npv,
  payTodayRange,
  payTodayStops,
  prepay,
  prepayAll,
  presentValue,
  quote,
  quoteAll,
  rankPlans,
  rollingPlan,
  rollingPlans,
  saleAmount,
  saleAppliesAt,
  termsForHorizon,
  upFrontReturn,
  type Method,
} from "./calc";
import { money, percent } from "./format";
import { CURRENT_SHEET, listPrices, parsePricingSheet, PricingSheetError } from "./pricing";

// Pin the 2026 sheet so these tests keep passing after CURRENT_SHEET moves to next year's.
const sheet = parsePricingSheet(raw2026);

const q = (months: number, method: Method, sale = true, members = 3) => quote(sheet, { members, months, method, sale });
const plan = (months: number, method: Method, horizon: number, sale = true, members = 3) =>
  rollingPlan(sheet, { members, months, method, sale }, horizon);
const pp = (months: number, sale = true, members = 3) => prepay(q(months, "installments", sale, members), q(months, "payInFull", sale, members));

describe("the spec's test cases (3 members, sale on)", () => {
  it("prices installments", () => {
    expect(money(q(6, "installments").total)).toBe("$1,875.60");
    expect(money(q(12, "installments").total)).toBe("$3,905.10");
    expect(money(q(24, "installments").total)).toBe("$7,962.30");
  });

  it("prices paid in full", () => {
    expect(money(q(6, "payInFull").total)).toBe("$1,835.04");
    expect(money(q(12, "payInFull").total)).toBe("$3,742.86");
    expect(money(q(24, "payInFull").total)).toBe("$7,313.34");
  });

  it("finds the prepay APR", () => {
    expect(percent(pp(6).apr ?? NaN)).toBe("10.90%");
    expect(percent(pp(12).apr ?? NaN)).toBe("9.45%");
    expect(percent(pp(24).apr ?? NaN)).toBe("9.07%");
  });

  it("rolls two 6-month terms paid in full over 12 months, the second without the sale", () => {
    const p = plan(6, "payInFull", 12);
    expect(money(p.total)).toBe("$3,822.48");
    expect(p.renewals.map((r) => r.quote.sale)).toEqual([true, false]);
    expect(p.renewals.map((r) => money(r.quote.total))).toEqual(["$1,835.04", "$1,987.44"]);
  });

  it("saves $172.38 with one 2-year term over two 1-year terms, all paid in full", () => {
    const twoYears = plan(24, "payInFull", 24);
    const twoOneYears = plan(12, "payInFull", 24);
    expect(twoOneYears.renewals.map((r) => r.quote.sale)).toEqual([true, true]);
    expect(money(twoOneYears.total - twoYears.total)).toBe("$172.38");
  });
});

describe("quote", () => {
  it("takes the sale off the down payment, and the down payment covers month 1", () => {
    const x = q(12, "installments");
    expect(x.saleDiscount).toBe(15090); // 30% of $503
    expect(x.dueToday).toBe(35210);
    expect(x.monthly).toBe(32300);
    expect(x.monthlyPayments).toBe(11);
    expect(x.flows).toHaveLength(12);
    expect(x.flows.slice(1).every((f) => f === 32300)).toBe(true);
    expect(x.total).toBe(35210 + 11 * 32300);
    expect(x.listPrice).toBe(50300 + 11 * 32300);
  });

  it("takes the same sale dollars plus the term's discount off paid in full", () => {
    const x = q(24, "payInFull");
    expect(x.saleDiscount).toBe(14970); // 30% of the $499 down payment
    expect(x.payInFullDiscount).toBe(64896); // 8% of $8,112
    expect(x.dueToday).toBe(x.total);
    expect(x.monthly).toBe(0);
    expect(x.monthlyPayments).toBe(0);
    expect(x.flows).toEqual([x.total, ...new Array<number>(23).fill(0)]);
    expect(q(6, "payInFull").payInFullDiscount).toBe(4056); // 2% of $2,028
    expect(q(12, "payInFull").payInFullDiscount).toBe(16224); // 4% of $4,056
  });

  it("gives both payment methods the same sale dollars", () => {
    for (const members of sheet.members) {
      for (const t of sheet.terms) {
        const inst = quote(sheet, { members, months: t.months, method: "installments", sale: true });
        const full = quote(sheet, { members, months: t.months, method: "payInFull", sale: true });
        expect(full.saleDiscount).toBe(inst.saleDiscount);
        expect(inst.saleDiscount).toBe(saleAmount(sheet, members, t.months));
      }
    }
  });

  it("charges list price for installments and only the paid-in-full discount without the sale", () => {
    expect(money(q(6, "installments", false).total)).toBe("$2,028.00");
    expect(money(q(6, "payInFull", false).total)).toBe("$1,987.44");
    expect(q(24, "installments", false).saleDiscount).toBe(0);
  });

  it("works out the per-month figures", () => {
    const x = q(24, "payInFull");
    expect(money(x.perMonth)).toBe("$304.72");
    expect(money(x.perMemberPerMonth)).toBe("$101.57");
    const five = q(12, "installments", true, 5);
    expect(five.perMemberPerMonth).toBeCloseTo(five.total / 12 / 5, 9);
  });

  it("uses each tier's own prices, never derived from another table", () => {
    // The sheet's 4-member 6-month installments add up to $2,327 at list, a dollar under the $2,328
    // paid-in-full list price. Both are kept exactly as printed.
    expect(q(6, "installments", false, 4).listPrice).toBe(232700);
    expect(q(6, "payInFull", false, 4).listPrice).toBe(232800);
    expect(money(q(6, "installments", true, 4).total)).toBe("$2,152.40");
    expect(money(q(24, "payInFull", true, 5).total)).toBe("$9,477.54");
  });

  it("covers all six options, shortest term first", () => {
    const all = quoteAll(sheet, 3, true);
    expect(all.map((x) => `${x.months}:${x.method}`)).toEqual([
      "6:installments",
      "6:payInFull",
      "12:installments",
      "12:payInFull",
      "24:installments",
      "24:payInFull",
    ]);
  });

  it("finds the cheapest option per month", () => {
    const c = cheapestPerMonth(quoteAll(sheet, 3, true));
    expect([c.months, c.method]).toEqual([24, "payInFull"]);
    expect(() => cheapestPerMonth([])).toThrow();
  });

  it("rejects family sizes and terms that aren't on the sheet", () => {
    expect(() => q(6, "installments", true, 6)).toThrow(RangeError);
    expect(() => q(18, "payInFull")).toThrow(RangeError);
  });
});

describe("prepay return", () => {
  it("measures the extra cash today and the dollars saved", () => {
    const x = pp(6);
    expect(money(x.extraToday)).toBe("$1,479.44");
    expect(money(x.saved)).toBe("$40.56");
    expect(x.flows).toEqual([-147944, 30400, 30400, 30400, 30400, 30400]);
    expect(money(pp(24).extraToday)).toBe("$6,964.04");
    expect(money(pp(24).saved)).toBe("$648.96");
  });

  it("states APR as 12 x the monthly IRR (not the effective annual rate)", () => {
    const x = pp(6);
    expect(x.apr).toBeCloseTo((x.monthlyRate ?? NaN) * 12, 12);
    expect(npv(x.flows, x.monthlyRate ?? NaN)).toBeCloseTo(0, 6);
  });

  it("doesn't depend on the sale, which takes the same dollars off both methods", () => {
    for (const months of [6, 12, 24]) {
      expect(pp(months, false).apr).toBeCloseTo(pp(months, true).apr ?? NaN, 12);
      expect(pp(months, false).saved).toBe(pp(months, true).saved);
    }
  });

  it("covers every term", () => {
    expect(prepayAll(sheet, 4, true).map((x) => x.months)).toEqual([6, 12, 24]);
  });

  it("only compares the same term, installments against paid in full", () => {
    expect(() => prepay(q(6, "installments"), q(12, "payInFull"))).toThrow(RangeError);
    expect(() => prepay(q(6, "payInFull"), q(6, "installments"))).toThrow(TypeError);
  });
});

describe("irr / npv / presentValue", () => {
  it("solves a textbook case", () => {
    // -100 now, +110 in a month: 10% a month.
    expect(irr([-100, 110])).toBeCloseTo(0.1, 12);
    // A $1,000 loan repaid at $88.85 a month for 12 months is about 12% APR.
    const r = irr([-1000, ...new Array<number>(12).fill(88.85)]);
    expect(r).not.toBeNull();
    expect((r ?? 0) * 12).toBeCloseTo(0.12, 3);
  });

  it("handles a negative return", () => {
    expect(irr([-100, 50, 40])).toBeLessThan(0);
  });

  it("returns null when there's nothing to solve", () => {
    expect(irr([])).toBeNull();
    expect(irr([100, 200])).toBeNull();
    expect(irr([-100, -200])).toBeNull();
    expect(irr([0, 0])).toBeNull();
  });

  it("discounts at a monthly-compounded annual rate", () => {
    expect(presentValue([100, 100], 0)).toBe(200);
    expect(presentValue([0, 101], 0.12)).toBeCloseTo(100, 9);
  });
});

describe("paying more than the down payment today", () => {
  /** 3 members, sale on, paying monthly, with `dollars` paid today. */
  const paid = (months: number, dollars: number | null) =>
    quote(sheet, { members: 3, months, method: "installments", sale: true, payToday: dollars === null ? null : dollars * 100 });

  it("leaves the dojo's plan alone at the down payment", () => {
    for (const months of [6, 12, 24]) {
      const plain = q(months, "installments");
      expect(paid(months, null)).toEqual({ ...plain, payToday: null });
      expect(plain.extraToday).toBe(0);
      expect(plain.extraDiscount).toBe(0);
      expect(plain.lastMonthly).toBe(plain.monthly);
      expect(plain.minDueToday).toBe(plain.dueToday);
    }
  });

  it("gives the extra the paid-in-full discount and spreads it over the monthly payments", () => {
    // $1,000 today on 6 months: $355.60 is the down payment after the sale, so $644.40 is extra.
    // At 2% off it pays off $657.55 of the $1,520 balance, leaving 5 x $172.49.
    const x = paid(6, 1000);
    expect(money(x.dueToday)).toBe("$1,000.00");
    expect(money(x.extraToday)).toBe("$644.40");
    expect(money(x.extraDiscount)).toBe("$13.15");
    expect(money(x.monthly)).toBe("$172.49");
    expect(x.lastMonthly).toBe(x.monthly);
    expect(x.monthlyPayments).toBe(5);
    expect(money(x.total)).toBe("$1,862.45");
    expect(q(6, "installments").total - x.total).toBe(x.extraDiscount);
  });

  it("puts leftover cents on the last payment", () => {
    // 1 year, $1,000 today: $2,878.10 left over 11 months doesn't split evenly.
    const x = paid(12, 1000);
    expect(money(x.monthly)).toBe("$261.64");
    expect(money(x.lastMonthly)).toBe("$261.70");
    expect(x.flows.slice(1)).toEqual([...new Array<number>(10).fill(26164), 26170]);
    expect(money(x.total)).toBe("$3,878.10");
  });

  it("can't go below the down payment", () => {
    expect(paid(6, 100).dueToday).toBe(35560);
    expect(paid(6, 100).extraToday).toBe(0);
    expect(quote(sheet, { members: 3, months: 6, method: "installments", sale: false, payToday: 30000 }).dueToday).toBe(50800);
  });

  it("stops once nothing is left to pay monthly, a little above paying in full", () => {
    const x = paid(6, 5000);
    expect(money(x.dueToday)).toBe("$1,845.20"); // $355.60 + 98% of $1,520
    expect(x.dueToday).toBe(x.maxDueToday);
    expect(x.monthly).toBe(0);
    expect(x.monthlyPayments).toBe(0);
    expect(x.total).toBe(x.dueToday);
    // Paying in full also takes the 2% off the down payment: $10.16 less.
    expect(money(x.total - q(6, "payInFull").total)).toBe("$10.16");
  });

  it("returns the same APR on any extra amount, less than paying in full", () => {
    const extraApr = (months: number, dollars: number) => upFrontReturn(q(months, "installments"), paid(months, dollars)).apr ?? NaN;
    expect(percent(extraApr(6, 1000))).toBe("8.13%");
    expect(percent(extraApr(6, 1500))).toBe("8.13%");
    expect(percent(extraApr(12, 1000))).toBe("8.24%");
    expect(percent(extraApr(24, 1000))).toBe("8.48%");
    expect(extraApr(24, 1000)).toBeLessThan(pp(24).apr ?? NaN);
    expect(extraAll(sheet, 3, true, null).every((r) => r.extraToday === 0 && r.apr === null)).toBe(true);
  });

  it("knows the slider's range", () => {
    // From the 2-year down payment after the sale to everything prepaid on the 2-year term.
    expect(payTodayRange(sheet, 3, true)).toEqual({ min: 34930, max: 735326 });
  });

  it("puts the slider's stops on round $50s between the exact ends", () => {
    const stops = payTodayStops({ min: 34930, max: 735326 });
    expect(stops.slice(0, 3)).toEqual([34930, 40000, 45000]);
    expect(stops.slice(-3)).toEqual([725000, 730000, 735326]);
    expect(stops).toHaveLength(141);
    // No round stop within $25 of an end.
    expect(payTodayStops({ min: 37600, max: 52000 })).toEqual([37600, 45000, 52000]);
    expect(payTodayStops({ min: 5000, max: 5000 })).toEqual([5000]);
    expect(nearestStop(stops, null)).toBe(0);
    expect(nearestStop(stops, 100)).toBe(0);
    expect(nearestStop(stops, 100000)).toBe(13);
    expect(nearestStop(stops, 102400)).toBe(13);
    expect(nearestStop(stops, 9_999_999)).toBe(140);
  });

  it("only applies to today's purchase, not renewals", () => {
    const p = rollingPlan(sheet, { members: 3, months: 6, method: "installments", sale: true, payToday: 100000 }, 12);
    expect(p.renewals.map((r) => r.quote.extraToday)).toEqual([64440, 0]);
    expect(money(p.total)).toBe("$3,890.45"); // $1,862.45 + $2,028.00
    // Paid-in-full plans don't change.
    const full = rollingPlan(sheet, { members: 3, months: 6, method: "payInFull", sale: true, payToday: 100000 }, 12);
    expect(money(full.total)).toBe("$3,822.48");
  });

  it("compares paying in full with the monthly plan as quoted", () => {
    const a = analyze(sheet, { members: 3, sale: true, horizon: 12, savingsRate: null, payToday: 100000 });
    const six = a.prepays.find((x) => x.months === 6);
    expect(money(six?.extraToday ?? NaN)).toBe("$835.04"); // $1,835.04 - $1,000.00
    expect(money(six?.saved ?? NaN)).toBe("$27.41"); // $1,862.45 - $1,835.04
    expect(money(a.extras.find((x) => x.months === 6)?.saved ?? NaN)).toBe("$13.15");
    // Fully prepaid on the monthly plan costs more today than paying in full: no return to speak of.
    const capped = analyze(sheet, { members: 3, sale: true, horizon: 12, savingsRate: null, payToday: 500000 });
    expect(capped.prepays.find((x) => x.months === 6)?.apr).toBeNull();
  });
});

describe("rolling comparison", () => {
  it("gets the sale only when a renewal lands on the next sale season", () => {
    expect([0, 6, 12, 18, 24].map((m) => saleAppliesAt(m, true))).toEqual([true, false, true, false, true]);
    expect([0, 12].map((m) => saleAppliesAt(m, false))).toEqual([false, false]);
    expect(plan(6, "installments", 24).renewals.map((r) => [r.start, r.quote.sale])).toEqual([
      [0, true],
      [6, false],
      [12, true],
      [18, false],
    ]);
  });

  it("adds up the renewals and lays the payments out month by month", () => {
    const p = plan(6, "installments", 12);
    expect(money(p.total)).toBe("$3,903.60"); // $1,875.60 + $2,028.00
    expect(p.flows).toHaveLength(12);
    expect(p.flows[6]).toBe(50800); // the second down payment, without the sale
    expect(money(p.perMonth)).toBe("$325.30");
  });

  it("only uses terms that fill the horizon", () => {
    expect(termsForHorizon(sheet, 12)).toEqual([6, 12]);
    expect(termsForHorizon(sheet, 24)).toEqual([6, 12, 24]);
    expect(rollingPlans(sheet, 3, true, 12)).toHaveLength(4);
    expect(rollingPlans(sheet, 3, true, 24)).toHaveLength(6);
    expect(() => plan(24, "payInFull", 12)).toThrow(RangeError);
  });

  it("ranks by total cost without a savings rate", () => {
    const ranked = rankPlans(rollingPlans(sheet, 3, true, 24), null);
    expect(ranked.map((r) => `${r.plan.months}:${r.plan.method}:${money(r.plan.total)}`)).toEqual([
      "24:payInFull:$7,313.34",
      "12:payInFull:$7,485.72",
      "6:payInFull:$7,644.96",
      "6:installments:$7,807.20",
      "12:installments:$7,810.20",
      "24:installments:$7,962.30",
    ]);
    expect(ranked[0]?.behindBest).toBe(0);
    expect(money(ranked[1]?.behindBest ?? NaN)).toBe("$172.38");
    expect(ranked[0]?.presentValue).toBe(ranked[0]?.plan.total);
  });

  it("ranks by today's dollars with a savings rate", () => {
    // Savings below every prepay APR: paying in full still wins.
    expect(rankPlans(rollingPlans(sheet, 3, true, 24), 0.04)[0]?.plan.method).toBe("payInFull");
    // Savings above every prepay APR: keeping the cash and paying monthly wins.
    const high = rankPlans(rollingPlans(sheet, 3, true, 24), 0.12);
    expect(high[0]?.plan.method).toBe("installments");
    expect(high[0]?.presentValue).toBeLessThan(high[0]?.plan.total ?? 0);
  });
});

describe("analyze", () => {
  it("puts it all together", () => {
    const a = analyze(sheet, { members: 3, sale: true, horizon: 12, savingsRate: null });
    expect(a.quotes).toHaveLength(6);
    expect(a.prepays).toHaveLength(3);
    expect(a.ranked).toHaveLength(4);
    expect(a.outsideHorizon).toEqual([24]);
    expect([a.ranked[0]?.plan.months, a.ranked[0]?.plan.method]).toEqual([12, "payInFull"]);
    expect(analyze(sheet, { members: 3, sale: true, horizon: 24, savingsRate: null }).outsideHorizon).toEqual([]);
  });
});

describe("pricing sheet", () => {
  it("is the 2026 sheet exactly as printed", () => {
    const rows = sheet.members.map((m) =>
      sheet.terms.map((t) => {
        const p = listPrices(sheet, m, t.months);
        return [p.downPayment, p.monthly, p.payInFull];
      }),
    );
    expect(rows).toEqual([
      [[508, 304, 2028], [503, 323, 4056], [499, 331, 8112]],
      [[582, 349, 2328], [575, 371, 4656], [572, 380, 9312]],
      [[658, 394, 2628], [647, 419, 5256], [645, 429, 10512]],
    ]);
    expect(sheet.terms.map((t) => [t.months, t.payInFullDiscountPercent])).toEqual([
      [6, 2],
      [12, 4],
      [24, 8],
    ]);
    expect(sheet.sale.percentOffDownPayment).toBe(30);
  });

  it("is what the app loads", () => {
    expect(CURRENT_SHEET.members).toEqual([3, 4, 5]);
    expect(CURRENT_SHEET.terms.map((t) => t.months)).toEqual([6, 12, 24]);
  });

  it("lists every problem in a broken sheet", () => {
    const broken = structuredClone(raw2026) as Record<string, unknown> & { installments: Record<string, Record<string, unknown>>; payInFull: Record<string, Record<string, unknown>> };
    delete broken.installments["4"]?.["12"];
    broken.payInFull["5"] = { "6": 2628, "12": "5,256", "24": 10512 };
    broken.sale = { name: "Holiday Sale", when: "around Christmas", percentOffDownPayment: 130 };
    try {
      parsePricingSheet(broken);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(PricingSheetError);
      expect((e as PricingSheetError).problems).toEqual([
        "sale.percentOffDownPayment must be a percent from 0 to under 100",
        "installments.4.12 is missing",
        "payInFull.5.12 must be a positive dollar amount",
      ]);
    }
  });

  it("catches family sizes missing from one table and stray terms", () => {
    const broken = structuredClone(raw2026) as unknown as { installments: Record<string, Record<string, unknown>>; payInFull: Record<string, unknown> };
    delete broken.payInFull["3"];
    broken.installments["4"] = { ...broken.installments["4"], "18": { downPayment: 1, monthly: 1 } };
    expect(() => parsePricingSheet(broken)).toThrow(/payInFull is missing 3 members[\s\S]*installments\.4\.18 is not one of the terms/);
    expect(() => parsePricingSheet(null)).toThrow(PricingSheetError);
  });

  it("accepts cents and sorts terms", () => {
    const next = structuredClone(raw2026) as unknown as { terms: unknown[]; installments: Record<string, Record<string, { monthly: number }>> };
    next.terms.reverse();
    const cell = next.installments["3"]?.["6"];
    if (cell) cell.monthly = 309.5;
    const parsed = parsePricingSheet(next);
    expect(parsed.terms.map((t) => t.months)).toEqual([6, 12, 24]);
    expect(quote(parsed, { members: 3, months: 6, method: "installments", sale: false }).monthly).toBe(30950);
    const bad = structuredClone(next);
    if (bad.installments["3"]?.["6"]) bad.installments["3"]["6"].monthly = 309.555;
    expect(() => parsePricingSheet(bad)).toThrow(/installments\.3\.6\.monthly/);
  });
});
