import type { ReactNode } from "react";

/** "DOJO [DUES]": italic condensed wordmark with a slanted red block, as on Red Stripe Ready. */
export function Wordmark() {
  return (
    <span className="flex items-center gap-2 font-display text-[27px] leading-none font-extrabold tracking-[0.02em] text-ink uppercase italic">
      <span>Dojo</span>
      <span className="slant bg-stripe py-[5px] pr-[13px] pl-[11px] text-white">Dues</span>
    </span>
  );
}

const FAMILY = ["--color-belt-white", "--color-belt-yellow", "--color-belt-orange", "--color-belt-green", "--color-belt-blue", "--color-belt-brown"];

/** A full-width woven belt across the top of the page: one length per rank colour (the whole family), with the red stripe tape. */
export function FamilyBelt({ className = "" }: { className?: string }) {
  const stops = FAMILY.map((c, i) => `var(${c}) ${(i * 100) / FAMILY.length}% ${((i + 1) * 100) / FAMILY.length}%`).join(", ");
  return (
    <span aria-hidden="true" className={`relative block ${className}`} style={{ background: `linear-gradient(90deg, ${stops})` }}>
      <span
        className="absolute inset-0"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, rgb(0 0 0 / 0.22) 0 1px, transparent 1px 5px), linear-gradient(180deg, rgb(255 255 255 / 0.14), rgb(0 0 0 / 0.32))",
        }}
      />
      <span className="absolute top-0 bottom-0 bg-stripe" style={{ right: "14%", width: 44, boxShadow: "-3px 0 0 var(--color-bg), 3px 0 0 var(--color-bg)" }} />
    </span>
  );
}

/** Slanted badge (Red Stripe Ready's outcome badge). Colour always comes with words. */
export function SlantBadge({ children, tone = "pass", shine = false, className = "" }: { children: ReactNode; tone?: "pass" | "stripe"; shine?: boolean; className?: string }) {
  const colors = tone === "pass" ? "bg-pass text-[#04170b]" : "bg-stripe text-white";
  return (
    <span
      className={`slant-sm inline-flex h-6 items-center gap-1 pr-2.5 pl-2 font-display text-[13px] leading-none font-extrabold tracking-[0.1em] whitespace-nowrap uppercase ${colors} ${shine ? "shine" : ""} ${className}`}
    >
      {children}
    </span>
  );
}

/** Corner brackets for a hero panel. */
export function Corners() {
  const c = "pointer-events-none absolute size-4 border-[#4a515c]";
  return (
    <>
      <span aria-hidden="true" className={`${c} top-2.5 left-2.5 border-t-2 border-l-2`} />
      <span aria-hidden="true" className={`${c} top-2.5 right-2.5 border-t-2 border-r-2`} />
      <span aria-hidden="true" className={`${c} bottom-2.5 left-2.5 border-b-2 border-l-2`} />
      <span aria-hidden="true" className={`${c} right-2.5 bottom-2.5 border-r-2 border-b-2`} />
    </>
  );
}

/** Small uppercase condensed label used for eyebrows and field names. */
export const eyebrow = "font-display text-[13px] font-bold tracking-[0.16em] uppercase";
/** Section headings, e.g. "ALL SIX OPTIONS". */
export const sectionTitle = "m-0 font-display text-2xl font-extrabold tracking-[0.08em] uppercase";
