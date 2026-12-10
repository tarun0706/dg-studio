import { weddingPhotos } from "./wedding-photos";

export type Category = "photography" | "wedding";
export type PhotoGenre = "Editorial" | "Portrait" | "Street" | "Wedding";
export type PhotoFilter = PhotoGenre | "All";

type BaseItem = {
  id: string;
  title: string;
  src: string;
  /** Smaller copy used as the 3D corridor texture (falls back to `src`). */
  texture?: string;
  width: number;
  height: number;
};

export type PhotoItem = BaseItem & {
  kind: "photo";
  genre: PhotoGenre;
  /** Optional details: shown in the lightbox only when filled in. */
  year?: number;
  camera?: string;
  lens?: string;
  settings?: string;
  location?: string;
  /** Short story for the lightbox. */
  story?: string;
};

export type GalleryItem = PhotoItem;

/**
 * The client's photographs, converted by scripts/prepare-photos.mjs.
 * Titles and genres are working titles; the originals carry no EXIF, so add
 * year / camera / lens / settings / location here and they appear in the lightbox.
 */
const photo = (n: number, width: number, height: number) => {
  const id = String(n).padStart(2, "0");
  return { src: `/gallery/photo-${id}.webp`, texture: `/gallery/photo-${id}-sm.webp`, width, height };
};

const photos: PhotoItem[] = [
  { kind: "photo", id: "p01", title: "Blindfolded Devi", genre: "Street", ...photo(1, 1280, 1706) },
  { kind: "photo", id: "p02", title: "Rim Light", genre: "Portrait", ...photo(2, 1080, 1440) },
  { kind: "photo", id: "p03", title: "Low Key", genre: "Portrait", ...photo(3, 1024, 1365) },
  { kind: "photo", id: "p04", title: "Easy Laughter", genre: "Portrait", ...photo(4, 1080, 1440) },
  { kind: "photo", id: "p05", title: "Pandal Night", genre: "Street", ...photo(5, 1280, 1706) },
  { kind: "photo", id: "p06", title: "Student Portfolio", genre: "Editorial", ...photo(6, 1541, 868) },
  { kind: "photo", id: "p07", title: "Before the Dance", genre: "Editorial", ...photo(7, 1024, 1365) },
  { kind: "photo", id: "p08", title: "Temple Jewellery", genre: "Editorial", ...photo(8, 1024, 1365) },
  { kind: "photo", id: "p09", title: "Stray, Watching", genre: "Street", ...photo(9, 1500, 2000) },
  { kind: "photo", id: "p10", title: "Two on the Wall", genre: "Street", ...photo(10, 1500, 2000) },
  { kind: "photo", id: "p11", title: "The Walking Stick", genre: "Street", ...photo(11, 1500, 2000) },
  { kind: "photo", id: "p12", title: "On His Shoulders", genre: "Street", ...photo(12, 1500, 2000) },
];

/** Wedding photographs: listed in lib/wedding-photos.ts (written by scripts/prepare-photos.mjs). */
const weddings: PhotoItem[] = weddingPhotos.map((w, i) => {
  const id = String(i + 1).padStart(2, "0");
  return {
    kind: "photo",
    id: `w${id}`,
    title: w.title,
    genre: "Wedding",
    src: `/gallery/wedding-${id}.webp`,
    texture: `/gallery/wedding-${id}-sm.webp`,
    width: w.width,
    height: w.height,
  };
});

export const galleries: Record<Category, GalleryItem[]> = {
  photography: photos,
  wedding: weddings,
};

export const categoryLabels: Record<Category, string> = {
  photography: "Photography",
  wedding: "Wedding",
};

export const photoFilters: PhotoFilter[] = ["All", "Editorial", "Portrait", "Street"];

/** Items shown in the grid (and stepped through in the lightbox). */
export function visibleItems(category: Category, filter: PhotoFilter): GalleryItem[] {
  // Weddings are one simple gallery, without filters.
  if (category === "wedding" || filter === "All") return galleries[category];
  return photos.filter((p) => p.genre === filter);
}

/** One-line description for captions. */
export function itemMeta(item: GalleryItem) {
  return item.year ? `${item.genre} · ${item.year}` : item.genre;
}

/** Short story for the lightbox; placeholder copy written from the item's details until real captions exist. */
export function itemStory(item: GalleryItem) {
  const mood: Record<PhotoGenre, string> = {
    Editorial: "Made for a story about place and the people who shape it",
    Portrait: "A slow sitting, mostly spent talking before the camera came up",
    Street: "Seen in passing and caught in one frame before the moment moved on",
    Wedding: "One of the small, unrepeatable moments of the day, kept as it happened",
  };
  if (item.story) return item.story;
  const where = item.location ? ` in ${item.location}` : "";
  const when = item.year ? `, ${item.year}` : "";
  return `${mood[item.genre]}. Photographed${where}${when}.`;
}
