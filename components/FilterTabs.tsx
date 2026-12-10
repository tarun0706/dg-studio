"use client";

import { useSlider } from "./useSlider";

type Props<T extends string> = {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  /** Optional count shown after each label. */
  count?: (v: T) => number;
  size?: "sm" | "md";
  className?: string;
};

/** Pill filter row whose active pill slides to the chosen option. */
export default function FilterTabs<T extends string>({ label, options, value, onChange, count, size = "md", className = "" }: Props<T>) {
  const { track, indicator } = useSlider<HTMLDivElement, HTMLSpanElement>(value);
  const pad = size === "sm" ? "px-3 py-1.5 text-[10px] tracking-[0.14em] sm:px-3.5" : "px-4 py-1.5 text-xs tracking-[0.1em]";

  return (
    <div ref={track} role="radiogroup" aria-label={label} className={`relative flex flex-wrap gap-1.5 ${className}`}>
      <span ref={indicator} aria-hidden="true" className="slide-pill rounded-full bg-fg" />
      {options.map((o) => {
        const selected = o === value;
        return (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={selected}
            data-active={selected}
            onClick={() => onChange(o)}
            className={`relative z-10 rounded-full border uppercase transition-colors duration-300 ${pad} ${
              selected ? "border-transparent text-bg" : "border-line text-muted hover:border-fg hover:text-fg"
            } ${size === "sm" && !selected ? "bg-bg/70" : ""}`}
          >
            {o}
            {count && <span className="ml-1 font-mono opacity-60">{count(o)}</span>}
          </button>
        );
      })}
    </div>
  );
}
