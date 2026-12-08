export type Category = "photography" | "artwork";

export type GalleryItem = {
  id: string;
  title: string;
  meta: string;
  src: string;
  width: number;
  height: number;
};

// Placeholder photos come from picsum.photos (CORS-enabled, so Three.js can
// use them as textures). Swap `src` for the client's own files in /public.
const photo = (seed: string, width: number, height: number) =>
  `https://picsum.photos/seed/${seed}/${width}/${height}`;

export const galleries: Record<Category, GalleryItem[]> = {
  photography: [
    { id: "p1", title: "Morning Haze", meta: "Landscape · 2024", src: photo("dg-haze", 800, 1000), width: 800, height: 1000 },
    { id: "p2", title: "Quiet Harbor", meta: "Seascape · 2024", src: photo("dg-harbor", 1000, 700), width: 1000, height: 700 },
    { id: "p3", title: "Concrete Light", meta: "Architecture · 2023", src: photo("dg-concrete", 800, 800), width: 800, height: 800 },
    { id: "p4", title: "Field Notes", meta: "Nature · 2023", src: photo("dg-field", 800, 1040), width: 800, height: 1040 },
    { id: "p5", title: "After Rain", meta: "Street · 2024", src: photo("dg-rain", 1000, 700), width: 1000, height: 700 },
    { id: "p6", title: "Still Water", meta: "Landscape · 2022", src: photo("dg-water", 820, 1000), width: 820, height: 1000 },
    { id: "p7", title: "Northern Edge", meta: "Travel · 2023", src: photo("dg-north", 900, 900), width: 900, height: 900 },
    { id: "p8", title: "Golden Hour", meta: "Portrait · 2024", src: photo("dg-golden", 800, 1000), width: 800, height: 1000 },
  ],
  artwork: [
    { id: "a1", title: "Ochre Sun", meta: "Acrylic on canvas · 2024", src: "/artwork/art-01.svg", width: 800, height: 1000 },
    { id: "a2", title: "Tide Study", meta: "Gouache · 2024", src: "/artwork/art-02.svg", width: 1000, height: 760 },
    { id: "a3", title: "Teal Field", meta: "Oil on board · 2023", src: "/artwork/art-03.svg", width: 800, height: 800 },
    { id: "a4", title: "Night Garden", meta: "Mixed media · 2023", src: "/artwork/art-04.svg", width: 800, height: 1040 },
    { id: "a5", title: "Soft Horizon", meta: "Acrylic · 2024", src: "/artwork/art-05.svg", width: 1000, height: 700 },
    { id: "a6", title: "Rose Interval", meta: "Pastel · 2022", src: "/artwork/art-06.svg", width: 820, height: 1000 },
    { id: "a7", title: "Coral Weather", meta: "Oil on linen · 2023", src: "/artwork/art-07.svg", width: 900, height: 900 },
    { id: "a8", title: "Blue Hour", meta: "Screen print · 2024", src: "/artwork/art-08.svg", width: 800, height: 1000 },
  ],
};

export const categoryLabels: Record<Category, string> = {
  photography: "Photography",
  artwork: "Artwork",
};
