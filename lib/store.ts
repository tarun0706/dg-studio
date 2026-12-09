import { create } from "zustand";
import type Lenis from "lenis";
import type { Category, PhotoFilter } from "./gallery";

export type Theme = "light" | "dark";
/** How the homepage exhibition is shown: the 3D walk or the masonry grid. */
export type ViewMode = "corridor" | "grid";

type PortfolioState = {
  theme: Theme;
  category: Category;
  photoFilter: PhotoFilter;
  /** Id of the item open in the lightbox, or null when closed. */
  lightboxId: string | null;
  lenis: Lenis | null;
  /** Current homepage exhibition view (set by the Corridor; the hero adapts to it). */
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  /** True while the pinned hero still hides the corridor stacked under it. */
  heroCovering: boolean;
  setHeroCovering: (covering: boolean) => void;
  /** The hero's 3D camera has drawn its first frames (or won't render at all). */
  sceneReady: boolean;
  setSceneReady: (ready: boolean) => void;
  /** The shutter loader has started opening; intro animations may run. */
  loaderDone: boolean;
  setLoaderDone: () => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setCategory: (category: Category) => void;
  setPhotoFilter: (filter: PhotoFilter) => void;
  openLightbox: (id: string) => void;
  closeLightbox: () => void;
  setLenis: (lenis: Lenis | null) => void;
};

export const usePortfolio = create<PortfolioState>((set, get) => ({
  theme: "dark",
  category: "photography",
  photoFilter: "All",
  lightboxId: null,
  lenis: null,
  viewMode: "corridor",
  setViewMode: (viewMode) => {
    if (viewMode !== get().viewMode) set({ viewMode });
  },
  heroCovering: false,
  sceneReady: false,
  setSceneReady: (sceneReady) => {
    if (sceneReady !== get().sceneReady) set({ sceneReady });
  },
  loaderDone: false,
  setLoaderDone: () => set({ loaderDone: true }),
  setHeroCovering: (heroCovering) => {
    if (heroCovering !== get().heroCovering) set({ heroCovering });
  },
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
    set({ category });
  },
  setPhotoFilter: (photoFilter) => set({ photoFilter }),
  openLightbox: (lightboxId) => set({ lightboxId }),
  closeLightbox: () => set({ lightboxId: null }),
  setLenis: (lenis) => set({ lenis }),
}));
