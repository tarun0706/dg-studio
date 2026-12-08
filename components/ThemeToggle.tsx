"use client";

import { useEffect } from "react";
import { usePortfolio, type Theme } from "@/lib/store";

export default function ThemeToggle() {
  const theme = usePortfolio((s) => s.theme);
  const toggleTheme = usePortfolio((s) => s.toggleTheme);

  // Pick up the theme the inline script in <head> applied before hydration.
  useEffect(() => {
    const applied = document.documentElement.dataset.theme as Theme | undefined;
    if (applied === "light" || applied === "dark") usePortfolio.setState({ theme: applied });
  }, []);

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="group relative grid size-9 place-items-center rounded-full border border-line text-fg transition-colors hover:bg-fg hover:text-bg"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-4 transition-transform duration-500 group-hover:rotate-45"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        {isDark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        )}
      </svg>
    </button>
  );
}
