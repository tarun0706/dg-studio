import { create } from "zustand";
import type { Category } from "./gallery";

export type Theme = "light" | "dark";

type PortfolioState = {
  theme: Theme;
  category: Category;
  /** Index of the image currently facing the camera in the 3D showcase. */
  activeIndex: number;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setCategory: (category: Category) => void;
  setActiveIndex: (index: number) => void;
};

export const usePortfolio = create<PortfolioState>((set, get) => ({
  theme: "light",
  category: "photography",
  activeIndex: 0,
  setTheme: (theme) => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {}
    set({ theme });
  },
  toggleTheme: () => get().setTheme(get().theme === "dark" ? "light" : "dark"),
  setCategory: (category) => {
    if (category === get().category) return;
    showcaseMotion.drag = 0;
    set({ category, activeIndex: 0 });
  },
  setActiveIndex: (activeIndex) => {
    if (activeIndex !== get().activeIndex) set({ activeIndex });
  },
}));

/**
 * Turns scroll progress (0 → 1) into a position along the carousel, measured in
 * images. Eased so the carousel settles on each image before moving on.
 */
export function scrollSteps(progress: number, count: number) {
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const x = progress * (count - 1);
  const whole = Math.min(Math.floor(x), count - 1);
  return whole + smooth(smooth(x - whole));
}

/**
 * Per-frame values shared between the DOM (ScrollTrigger, pointer events) and
 * the Three.js render loop. Kept outside React state so updating them never
 * causes a re-render.
 */
export const showcaseMotion = {
  /** 0 → 1 progress of the pinned showcase section. */
  progress: 0,
  /** Extra rotation (radians) added by dragging. */
  drag: 0,
  /** Pointer position in -1..1, used for a subtle parallax tilt. */
  pointerX: 0,
  pointerY: 0,
};
