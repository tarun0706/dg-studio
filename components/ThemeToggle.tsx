"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { usePortfolio, type Theme } from "@/lib/store";

const IRIS_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const IRIS_MS = 500;

/**
 * Dark / light switch. The new theme opens out of the button like a lens aperture
 * (a circular clip-path reveal via the View Transitions API), while the icon turns a
 * crisp half step. Browsers without view transitions, and reduced motion, just switch.
 */
export default function ThemeToggle() {
  const theme = usePortfolio((s) => s.theme);
  const setTheme = usePortfolio((s) => s.setTheme);
  const [turns, setTurns] = useState(0);

  // Pick up the theme the inline script in <head> applied before hydration.
  useEffect(() => {
    const applied = document.documentElement.dataset.theme as Theme | undefined;
    if (applied === "light" || applied === "dark") usePortfolio.setState({ theme: applied });
  }, []);

  const isDark = theme === "dark";
  const Icon = isDark ? Sun : Moon;

  const toggle = (e: MouseEvent<HTMLButtonElement>) => {
    const next: Theme = isDark ? "light" : "dark";
    setTurns((t) => t + 1);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduced) {
      setTheme(next);
      return;
    }

    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    const root = document.documentElement;
    // No colour fades inside the snapshot: the iris is the transition.
    root.classList.add("theme-iris");
    const transition = document.startViewTransition(() => flushSync(() => setTheme(next)));
    transition.ready
      .then(() =>
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: IRIS_MS, easing: IRIS_EASE, pseudoElement: "::view-transition-new(root)" },
        ),
      )
      .catch(() => {});
    transition.finished.finally(() => root.classList.remove("theme-iris"));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="grid size-9 place-items-center rounded-full border border-line transition-colors hover:bg-fg hover:text-bg"
    >
      <span
        aria-hidden="true"
        data-theme-icon
        className="grid place-items-center"
        style={{ transform: `rotate(${turns * 180}deg)`, transition: `transform ${IRIS_MS}ms ${IRIS_EASE}` }}
      >
        <Icon className="size-4" strokeWidth={1.5} />
      </span>
    </button>
  );
}
