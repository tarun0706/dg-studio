"use client";

import { categoryLabels, type Category } from "@/lib/gallery";
import { usePortfolio } from "@/lib/store";

const categories: Category[] = ["photography", "artwork"];

export default function CategorySwitch() {
  const category = usePortfolio((s) => s.category);
  const setCategory = usePortfolio((s) => s.setCategory);
  const activeIdx = categories.indexOf(category);

  return (
    <div
      role="radiogroup"
      aria-label="Gallery"
      className="relative grid grid-cols-2 rounded-full border border-line p-1 text-[11px] tracking-[0.14em] uppercase sm:text-xs"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-fg transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ transform: `translateX(${activeIdx * 100}%)` }}
      />
      {categories.map((c) => {
        const selected = c === category;
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setCategory(c)}
            className={`relative z-10 rounded-full px-3 py-1.5 transition-colors duration-500 sm:px-5 ${
              selected ? "text-bg" : "text-muted hover:text-fg"
            }`}
          >
            {categoryLabels[c]}
          </button>
        );
      })}
    </div>
  );
}
