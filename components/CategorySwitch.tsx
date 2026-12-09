"use client";

import { categoryLabels, type Category } from "@/lib/gallery";
import { usePortfolio } from "@/lib/store";

const categories: Category[] = ["photography", "artwork"];

/**
 * Photography | Artwork switch. Horizontal above the grid; vertical (a slim rail
 * with the labels running upwards) on the left of the 3D corridor.
 */
export default function CategorySwitch({ orientation = "horizontal" }: { orientation?: "horizontal" | "vertical" }) {
  const category = usePortfolio((s) => s.category);
  const setCategory = usePortfolio((s) => s.setCategory);
  const activeIdx = categories.indexOf(category);
  const vertical = orientation === "vertical";

  return (
    <div
      role="radiogroup"
      aria-label="Gallery"
      aria-orientation={orientation}
      className={`relative grid rounded-full border border-line bg-bg/70 p-1 text-[10px] tracking-[0.14em] uppercase sm:text-[11px] ${
        vertical ? "grid-rows-2" : "grid-cols-2"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute rounded-full bg-fg transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          vertical ? "inset-x-1 top-1 h-[calc(50%-4px)]" : "inset-y-1 left-1 w-[calc(50%-4px)]"
        }`}
        style={{ transform: vertical ? `translateY(${activeIdx * 100}%)` : `translateX(${activeIdx * 100}%)` }}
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
            className={`relative z-10 flex items-center justify-center rounded-full whitespace-nowrap transition-colors duration-500 ${
              vertical ? "px-2 py-4" : "px-4 py-1.5 sm:px-5"
            } ${selected ? "text-bg" : "text-muted hover:text-fg"}`}
          >
            <span className={`inline-flex items-center ${vertical ? "rotate-180 [writing-mode:vertical-rl]" : ""}`}>
              <span
                aria-hidden="true"
                className={`rounded-full bg-accent transition-all duration-500 ${
                  vertical
                    ? selected
                      ? "mb-1.5 h-1 w-1 opacity-100"
                      : "mb-0 h-0 w-1 opacity-0"
                    : selected
                      ? "mr-1.5 h-1 w-1 opacity-100"
                      : "mr-0 h-1 w-0 opacity-0"
                }`}
              />
              {categoryLabels[c]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
