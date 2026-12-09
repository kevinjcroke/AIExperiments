import { Minus, Plus } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

export const label = "font-display text-sm font-bold tracking-[0.16em] text-ink-2 uppercase";
export const hintText = "m-0 text-xs leading-[17px] text-ink-3";

/** A radio group drawn as a segmented control. Arrow keys move between options (native radios). */
export function Segmented<T extends string | number>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: readonly { value: T; label: string; spoken?: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className={`${label} mb-2 p-0`}>{legend}</legend>
      <div className="flex gap-[3px] rounded-sm border border-line bg-surface-2 p-[3px]">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label key={String(o.value)} className="relative min-w-0 flex-1">
              <input type="radio" className="radio" name={name} value={String(o.value)} checked={on} onChange={() => onChange(o.value)} aria-label={o.spoken} />
              <span
                className={`choice flex h-11 items-center justify-center rounded-[8px] px-2 font-display text-lg font-bold tracking-[0.08em] whitespace-nowrap uppercase tabular ${
                  on ? "bg-ink text-bg" : "text-ink-2"
                }`}
              >
                {o.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Switch({ label: text, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span id={`${id}-label`} className={label}>
        {text}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onClick={() => onChange(!checked)}
        className={`btn flex h-[50px] items-center gap-3 rounded-sm border px-3 text-left ${checked ? "border-stripe/70 bg-[#1f1416]" : "border-line-strong bg-control"}`}
      >
        <span className={`relative h-7 w-12 flex-none rounded-full transition-colors ${checked ? "bg-stripe" : "bg-surface-3"}`} aria-hidden="true">
          <span className={`switch-knob absolute top-1 left-1 size-5 rounded-full ${checked ? "translate-x-5 bg-white" : "bg-ink-3"}`} />
        </span>
        <span className={`font-display text-lg font-bold tracking-[0.1em] uppercase ${checked ? "text-ink" : "text-ink-2"}`}>{checked ? "On" : "Off"}</span>
      </button>
      {hint && (
        <p id={`${id}-hint`} className={hintText}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function RateInput({ label: text, value, onChange, error, hint }: { label: string; value: string; onChange: (v: string) => void; error: string | null; hint: ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className={label}>
        {text}
      </label>
      <div
        className={`flex h-[50px] items-center rounded-sm border-2 bg-bg px-3 focus-within:border-ink ${error ? "border-stripe-hot" : "border-line-strong"}`}
      >
        <input
          id={id}
          type="text"
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          placeholder="e.g. 4.5"
          maxLength={8}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint`}
          className="w-full min-w-0 border-0 bg-transparent font-display text-[26px] font-extrabold tabular text-ink shadow-none outline-none placeholder:text-lg placeholder:font-semibold placeholder:text-ink-3"
        />
        <span className="pl-2 font-display text-xl font-extrabold text-ink-3" aria-hidden="true">
          %
        </span>
      </div>
      <p id={`${id}-hint`} className={`${hintText} ${error ? "font-semibold text-stripe-text" : ""}`}>
        {error ?? hint}
      </p>
    </div>
  );
}

/** A +/- button beside a slider; hold it to repeat, faster the longer it's held (as on Red Stripe Ready). */
export function Stepper({ dir, label: text, onStep }: { dir: 1 | -1; label: string; onStep: () => void }) {
  const stepRef = useRef(onStep);
  stepRef.current = onStep;
  const timer = useRef<number | null>(null);

  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const start = () => {
    stop();
    stepRef.current();
    const repeat = (delay: number) => {
      timer.current = window.setTimeout(() => {
        stepRef.current();
        repeat(Math.max(45, delay * 0.85));
      }, delay);
    };
    repeat(420);
  };

  const Icon = dir === 1 ? Plus : Minus;
  return (
    <button
      type="button"
      aria-label={text}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onClick={(e) => {
        // Keyboard activation (Enter/Space) arrives as a click with detail 0.
        if (e.detail === 0) onStep();
      }}
      onContextMenu={(e) => e.preventDefault()}
      className="btn flex size-11 flex-none touch-none items-center justify-center rounded-sm border border-line-strong bg-control select-none"
    >
      <Icon className="size-5" strokeWidth={2.6} aria-hidden="true" />
    </button>
  );
}
