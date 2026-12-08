/** The calculator's inputs, saved to localStorage so they're still there next visit. */
import { HORIZONS, type Horizon } from "./calc";
import type { PricingSheet } from "./pricing";

export const STORAGE_KEY = "dojo-dues:inputs";

export interface Settings {
  members: number;
  sale: boolean;
  horizon: Horizon;
  /** What's typed in the savings-rate box, kept as text so the field shows exactly what was entered. */
  savingsRateText: string;
}

export function defaultSettings(sheet: PricingSheet): Settings {
  return { members: sheet.members[0] ?? 3, sale: true, horizon: 12, savingsRateText: "" };
}

/** Never trust storage: anything missing, stale or hand-edited falls back to the default. */
export function sanitizeSettings(raw: unknown, sheet: PricingSheet): Settings {
  const d = defaultSettings(sheet);
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Record<string, unknown>;
  return {
    members: typeof r.members === "number" && sheet.members.includes(r.members) ? r.members : d.members,
    sale: typeof r.sale === "boolean" ? r.sale : d.sale,
    horizon: HORIZONS.find((h) => h === r.horizon) ?? d.horizon,
    savingsRateText: typeof r.savingsRateText === "string" ? r.savingsRateText.slice(0, 8) : d.savingsRateText,
  };
}

export function loadSettings(sheet: PricingSheet): Settings {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return sanitizeSettings(text ? JSON.parse(text) : null, sheet);
  } catch {
    return defaultSettings(sheet);
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // storage unavailable (private mode or full): the calculator still works, it just won't remember
  }
}
