# Dojo Dues

Compare the dojo's family membership options (6 months, 1 year or 2 years, paid monthly or in full) and see which is cheapest, what paying in full (or a bigger down payment) really returns, and how back-to-back terms add up once renewals miss the Holiday Sale. Inputs are saved in the browser (localStorage). No backend.

**Stack:** Vite · React 19 · TypeScript (strict) · Tailwind v4 · lucide-react · vitest

**Design:** the same look as [Red Stripe Ready](../KravMagaPhysical/): the dark mat background with a red glow, Barlow Condensed display type, the woven belt band (here every rank colour, for the whole family), the italic wordmark with a slanted red block, a hero panel with corner brackets, and numbered cards. The design tokens are copied into the `@theme` block in `src/index.css`.

## Scripts

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm test
npm run build
```

## Layout

| Path | What |
| --- | --- |
| `src/data/pricing-2026.json` | The 2026 Holiday Sale sheet (Legacy family pricing), exactly as printed: an installments table (down payment / monthly) and a paid-in-full table (original price), plus the sale and paid-in-full discount percents |
| `src/lib/pricing.ts` | Sheet types, validation (`parsePricingSheet` lists every problem it finds), and `CURRENT_SHEET` |
| `src/lib/calc.ts` | All the math, pure and in integer cents: quotes, the prepay return (IRR), present value, rolling plans and ranking |
| `src/lib/recommend.ts` | The plain-English recommendation, built from `analyze()`'s result |
| `src/lib/format.ts` | Currency, percents, plan names, and the savings-rate parser |
| `src/lib/settings.ts` | Inputs saved to localStorage, sanitized on load |
| `src/components/`, `src/App.tsx`, `src/index.css` | UI only. On phones: inputs, recommendation, the six options, then the rolling comparison. From 960px: recommendation and rolling comparison on the left, the six options on the right |

## Rules

- **Paying monthly:** the down payment covers month 1, so the total is down payment + (months − 1) × monthly.
- **Sale:** 30% off the installment down payment. Paid in full gets the same dollar amount off (30% of that family size and term's down payment).
- **Paying in full:** the original price, minus the sale amount, minus 2% (6 months), 4% (1 year) or 8% (2 years) of the original price.
- **A bigger down payment (the slider):** paying monthly, you can pay more than the dojo's down payment today. The down payment is the minimum and is what the sale comes off. Each extra dollar gets the term's paid-in-full discount: at x% off it clears 1 ÷ (1 − x%) dollars of the monthly payments, which drop evenly (whole cents; the last payment takes the leftover cents). The top of the slider pays the 2-year plan off entirely. Paying a plan off this way still costs x% of the down payment more than paying in full, because paying in full also discounts the down payment. The extra only goes to today's term; renewals start from the dojo's down payment. Its return is shown as an APR the same way as the prepay return (8.13% to 8.48% for 3 members on the 2026 sheet, whatever the amount).
- **Sale season:** the sale only runs around Christmas. In the rolling comparison a renewal gets the sale only if the first term did and the renewal starts a whole number of years later (so the second of two 6-month terms doesn't; both 1-year terms do). Renewals are priced from the same sheet.
- **Prepay return:** the cash flows are −(paid-in-full price − what you pay today on the monthly plan) today, then +monthly for each skipped payment. The monthly IRR is found by bisection and shown as an APR (× 12). The sale takes the same dollars off both methods, so it doesn't change this return.
- **Savings rate (optional):** treated as an APR compounded monthly, the same basis. With a rate, plans are ranked by present value (cost in today's dollars), so if your savings earn more than prepaying returns, the recommendation switches to paying monthly.
- **Cheapest** on the options table is the lowest effective cost per month (total ÷ term months). The recommendation is based on the rolling comparison over the chosen horizon instead, which accounts for renewals.

Worked numbers for 3 members with the sale are in `src/lib/calc.test.ts` (for example: 6 months $1,875.60 monthly vs $1,835.04 in full, a 10.90% APR return on prepaying).

Note: the sheet's 4-member 6-month installments add up to $2,327 at list price, a dollar under the $2,328 paid-in-full list price. Both are used exactly as printed.

## Next year's sheet

1. Copy `src/data/pricing-2026.json` to `pricing-2027.json` and type in the new numbers.
2. In `src/lib/pricing.ts`, import the new file for `CURRENT_SHEET`.
3. `npm test`: the sheet is validated on load (every family size needs every term in both tables). The existing tests stay pinned to the 2026 sheet.

Family sizes and terms come from the sheet, so adding a 6-member tier or a new term length is a data change too. (Rolling horizons are 12 and 24 months, in `HORIZONS` in `calc.ts`.)
