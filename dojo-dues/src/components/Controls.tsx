import { useId, type ReactNode } from "react";

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  const Tag = htmlFor ? "label" : "span";
  return (
    <div className="flex flex-col gap-2">
      <Tag {...(htmlFor ? { htmlFor } : {})} className="text-sm font-semibold text-ink">
        {label}
      </Tag>
      {children}
      {hint && <p className="m-0 text-[13px] leading-snug text-ink-3">{hint}</p>}
    </div>
  );
}

/** A radio group drawn as a segmented control. */
export function Segmented<T extends string | number>({
  legend,
  options,
  value,
  onChange,
  hint,
}: {
  legend: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  hint?: ReactNode;
}) {
  const name = useId();
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className="mb-2 p-0 text-sm font-semibold text-ink">{legend}</legend>
      <div className="flex rounded-[12px] bg-nosale p-1">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label key={String(o.value)} className="relative flex-1">
              <input type="radio" className="radio" name={name} value={String(o.value)} checked={on} onChange={() => onChange(o.value)} />
              <span
                className={`choice flex h-11 items-center justify-center rounded-[9px] px-2 text-[15px] font-semibold ${
                  on ? "bg-card text-ink shadow-[0_1px_3px_rgb(28_25_23/0.18)]" : "text-ink-2 hover:text-ink"
                }`}
              >
                {o.label}
              </span>
            </label>
          );
        })}
      </div>
      {hint && <p className="m-0 text-[13px] leading-snug text-ink-3">{hint}</p>}
    </fieldset>
  );
}

export function Switch({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <span id={`${id}-label`} className="text-sm font-semibold text-ink">
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onClick={() => onChange(!checked)}
        className="flex h-[52px] cursor-pointer items-center gap-3 rounded-[12px] border border-line bg-card px-3 text-left"
      >
        <span className={`relative h-7 w-12 flex-none rounded-full transition-colors ${checked ? "bg-seal" : "bg-line-2"}`} aria-hidden="true">
          <span className={`switch-knob absolute top-1 left-1 size-5 rounded-full bg-white shadow ${checked ? "translate-x-5" : ""}`} />
        </span>
        <span className="text-[15px] font-semibold">{checked ? "On" : "Off"}</span>
      </button>
      {hint && (
        <p id={`${id}-hint`} className="m-0 text-[13px] leading-snug text-ink-3">
          {hint}
        </p>
      )}
    </div>
  );
}

export function RateInput({ label, value, onChange, error, hint }: { label: string; value: string; onChange: (v: string) => void; error: string | null; hint: ReactNode }) {
  const id = useId();
  return (
    <Field
      label={label}
      htmlFor={id}
      hint={
        <span id={`${id}-hint`} className={error ? "font-medium text-seal" : undefined}>
          {error ?? hint}
        </span>
      }
    >
      <div
        className={`flex h-[52px] items-center rounded-[12px] border bg-card px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-seal ${
          error ? "border-seal" : "border-line"
        }`}
      >
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="e.g. 4.5"
          maxLength={8}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint`}
          className="tabular w-full min-w-0 border-0 bg-transparent text-[17px] font-semibold outline-none placeholder:font-normal placeholder:text-ink-3"
        />
        <span className="pl-2 text-[15px] font-semibold text-ink-3" aria-hidden="true">
          %
        </span>
      </div>
    </Field>
  );
}
