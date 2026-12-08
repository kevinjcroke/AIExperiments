/**
 * The dojo's price sheet: its shape, validation, and the sheet the app uses.
 *
 * The JSON in src/data/ mirrors the printed sheet (dollars, percents, one table for installments and
 * one for paid in full). Nothing in it is derived from anything else. To roll over to next year's
 * sheet, add a new JSON file and point CURRENT_SHEET at it.
 */
import sheet2026 from "../data/pricing-2026.json";

export interface Term {
  /** Term length in months, e.g. 6, 12, 24. */
  months: number;
  /** As printed on the sheet, e.g. "1 year". */
  label: string;
  /** Discount on the original paid-in-full price, in percent (2 means 2%). */
  payInFullDiscountPercent: number;
}

/** One row of the installment table, in dollars. */
export interface InstallmentPrice {
  downPayment: number;
  monthly: number;
}

export interface PricingSheet {
  name: string;
  year: number;
  sale: {
    name: string;
    /** When the sale runs, for copy: "around Christmas". */
    when: string;
    /** Percent off the installment down payment. Paid in full gets the same dollar amount off. */
    percentOffDownPayment: number;
  };
  /** Sorted shortest first. */
  terms: Term[];
  /** Family sizes on the sheet, smallest first. */
  members: number[];
  /** installments[members][months], in dollars. */
  installments: Record<string, Record<string, InstallmentPrice>>;
  /** payInFull[members][months]: the original paid-in-full price, in dollars. */
  payInFull: Record<string, Record<string, number>>;
}

/** Everything the sheet says about one family size and term, in dollars. */
export interface ListPrices {
  term: Term;
  downPayment: number;
  monthly: number;
  payInFull: number;
}

export class PricingSheetError extends Error {
  constructor(public readonly problems: string[]) {
    super(`Invalid pricing sheet:\n- ${problems.join("\n- ")}`);
    this.name = "PricingSheetError";
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A positive dollar amount with at most two decimals. */
const isDollars = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v > 0 && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;

const isPercent = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v < 100;

const isWhole = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v > 0;

/**
 * Check a raw sheet and return it typed. Every family size must have every term in both tables, so
 * the calculator never has to guess. Throws PricingSheetError listing every problem found.
 */
export function parsePricingSheet(raw: unknown): PricingSheet {
  const problems: string[] = [];
  const bad = (msg: string) => problems.push(msg);
  if (!isObject(raw)) throw new PricingSheetError(["the sheet must be a JSON object"]);

  const { name, year, sale, terms, installments, payInFull } = raw;
  if (typeof name !== "string" || !name.trim()) bad("name must be a non-empty string");
  if (!isWhole(year)) bad("year must be a whole number");

  if (!isObject(sale)) bad("sale must be an object");
  else {
    if (typeof sale.name !== "string" || !sale.name.trim()) bad("sale.name must be a non-empty string");
    if (typeof sale.when !== "string" || !sale.when.trim()) bad("sale.when must be a non-empty string");
    if (!isPercent(sale.percentOffDownPayment)) bad("sale.percentOffDownPayment must be a percent from 0 to under 100");
  }

  const termList: Term[] = [];
  if (!Array.isArray(terms) || terms.length === 0) bad("terms must be a non-empty array");
  else {
    terms.forEach((t: unknown, i) => {
      if (!isObject(t)) return bad(`terms[${i}] must be an object`);
      if (!isWhole(t.months)) return bad(`terms[${i}].months must be a whole number of months`);
      if (typeof t.label !== "string" || !t.label.trim()) return bad(`terms[${i}].label must be a non-empty string`);
      if (!isPercent(t.payInFullDiscountPercent)) return bad(`terms[${i}].payInFullDiscountPercent must be a percent from 0 to under 100`);
      if (termList.some((x) => x.months === t.months)) return bad(`terms[${i}]: ${t.months} months is listed twice`);
      termList.push({ months: t.months, label: t.label, payInFullDiscountPercent: t.payInFullDiscountPercent });
    });
  }
  termList.sort((a, b) => a.months - b.months);

  const memberKeys = (table: unknown, tableName: string): string[] => {
    if (!isObject(table)) {
      bad(`${tableName} must be an object keyed by family size`);
      return [];
    }
    const keys = Object.keys(table);
    if (keys.length === 0) bad(`${tableName} has no family sizes`);
    for (const k of keys) if (!/^[1-9]\d*$/.test(k)) bad(`${tableName}: "${k}" is not a family size`);
    return keys;
  };
  const instKeys = memberKeys(installments, "installments");
  const pifKeys = memberKeys(payInFull, "payInFull");
  for (const k of instKeys) if (!pifKeys.includes(k)) bad(`payInFull is missing ${k} members`);
  for (const k of pifKeys) if (!instKeys.includes(k)) bad(`installments is missing ${k} members`);

  if (isObject(installments)) {
    for (const m of instKeys) {
      const row = installments[m];
      if (!isObject(row)) {
        bad(`installments.${m} must be an object keyed by term months`);
        continue;
      }
      for (const t of termList) {
        const cell = row[String(t.months)];
        if (!isObject(cell)) {
          bad(`installments.${m}.${t.months} is missing`);
          continue;
        }
        if (!isDollars(cell.downPayment)) bad(`installments.${m}.${t.months}.downPayment must be a positive dollar amount`);
        if (!isDollars(cell.monthly)) bad(`installments.${m}.${t.months}.monthly must be a positive dollar amount`);
      }
      for (const k of Object.keys(row)) {
        if (!termList.some((t) => String(t.months) === k)) bad(`installments.${m}.${k} is not one of the terms`);
      }
    }
  }
  if (isObject(payInFull)) {
    for (const m of pifKeys) {
      const row = payInFull[m];
      if (!isObject(row)) {
        bad(`payInFull.${m} must be an object keyed by term months`);
        continue;
      }
      for (const t of termList) {
        if (!isDollars(row[String(t.months)])) bad(`payInFull.${m}.${t.months} must be a positive dollar amount`);
      }
      for (const k of Object.keys(row)) {
        if (!termList.some((t) => String(t.months) === k)) bad(`payInFull.${m}.${k} is not one of the terms`);
      }
    }
  }

  if (problems.length) throw new PricingSheetError(problems);
  return {
    name: name as string,
    year: year as number,
    sale: sale as PricingSheet["sale"],
    terms: termList,
    members: instKeys.map(Number).sort((a, b) => a - b),
    installments: installments as PricingSheet["installments"],
    payInFull: payInFull as PricingSheet["payInFull"],
  };
}

/** List prices for one family size and term, straight from the sheet (dollars). */
export function listPrices(sheet: PricingSheet, members: number, months: number): ListPrices {
  const term = sheet.terms.find((t) => t.months === months);
  const inst = sheet.installments[String(members)]?.[String(months)];
  const pif = sheet.payInFull[String(members)]?.[String(months)];
  if (!term || !inst || pif === undefined) throw new RangeError(`No price for ${members} members, ${months} months`);
  return { term, downPayment: inst.downPayment, monthly: inst.monthly, payInFull: pif };
}

/** The sheet the app uses. Next year: add pricing-2027.json and import it here. */
export const CURRENT_SHEET: PricingSheet = parsePricingSheet(sheet2026);
