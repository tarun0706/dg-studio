export type Category = "photography" | "artwork";
export type PhotoGenre = "Editorial" | "Portrait" | "Street";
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

export type ArtItem = BaseItem & {
  kind: "art";
  year: number;
  medium: string;
  dimensions: string;
  edition: string;
};

export type GalleryItem = PhotoItem | ArtItem;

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

const artworks: ArtItem[] = [
  { kind: "art", id: "a1", title: "Ochre Sun", year: 2024, src: "/artwork/art-01.svg", width: 800, height: 1000, medium: "Acrylic on canvas", dimensions: "60 × 75 cm", edition: "Original" },
  { kind: "art", id: "a2", title: "Tide Study", year: 2024, src: "/artwork/art-02.svg", width: 1000, height: 760, medium: "Gouache on paper", dimensions: "50 × 38 cm", edition: "Edition of 25" },
  { kind: "art", id: "a3", title: "Teal Field", year: 2023, src: "/artwork/art-03.svg", width: 800, height: 800, medium: "Oil on board", dimensions: "45 × 45 cm", edition: "Original" },
  { kind: "art", id: "a4", title: "Night Garden", year: 2023, src: "/artwork/art-04.svg", width: 800, height: 1040, medium: "Digital mixed media", dimensions: "40 × 52 cm print", edition: "Edition of 50" },
  { kind: "art", id: "a5", title: "Soft Horizon", year: 2024, src: "/artwork/art-05.svg", width: 1000, height: 700, medium: "Acrylic on canvas", dimensions: "100 × 70 cm", edition: "Sold" },
  { kind: "art", id: "a6", title: "Rose Interval", year: 2022, src: "/artwork/art-06.svg", width: 820, height: 1000, medium: "Soft pastel", dimensions: "41 × 50 cm", edition: "Original" },
  { kind: "art", id: "a7", title: "Coral Weather", year: 2023, src: "/artwork/art-07.svg", width: 900, height: 900, medium: "Oil on linen", dimensions: "80 × 80 cm", edition: "Original" },
  { kind: "art", id: "a8", title: "Blue Hour", year: 2024, src: "/artwork/art-08.svg", width: 800, height: 1000, medium: "Screen print", dimensions: "50 × 62 cm", edition: "Edition of 30" },
];

export const galleries: Record<Category, GalleryItem[]> = {
  photography: photos,
  artwork: artworks,
};

export const categoryLabels: Record<Category, string> = {
  photography: "Photography",
  artwork: "Artwork",
};

export const photoFilters: PhotoFilter[] = ["All", "Editorial", "Portrait", "Street"];

/** Items shown in the grid (and stepped through in the lightbox). */
export function visibleItems(category: Category, filter: PhotoFilter): GalleryItem[] {
  if (category === "artwork" || filter === "All") return galleries[category];
  return photos.filter((p) => p.genre === filter);
}

/** One-line description for captions. */
export function itemMeta(item: GalleryItem) {
  if (item.kind === "art") return `${item.medium} · ${item.year}`;
  return item.year ? `${item.genre} · ${item.year}` : item.genre;
}

/** Short story for the lightbox; placeholder copy written from the item's details until real captions exist. */
export function itemStory(item: GalleryItem) {
  if (item.kind === "photo") {
    const mood: Record<PhotoGenre, string> = {
      Editorial: "Made for a story about place and the people who shape it",
      Portrait: "A slow sitting, mostly spent talking before the camera came up",
      Street: "Seen in passing and caught in one frame before the moment moved on",
    };
    if (item.story) return item.story;
    const where = item.location ? ` in ${item.location}` : "";
    const when = item.year ? `, ${item.year}` : "";
    return `${mood[item.genre]}. Photographed${where}${when}.`;
  }
  return `${item.medium}, ${item.year}. Built up from colour notes taken on location, then worked in the studio over several weeks. ${item.edition === "Sold" ? "The original has found a home; prints may be available." : `Available as ${item.edition.toLowerCase()}.`}`;
}
