export type CertificateCategory = "Award" | "Exhibition" | "Certification" | "Residency";

export type Certificate = {
  id: string;
  title: string;
  issuer: string;
  year: number;
  category: CertificateCategory;
  /** Path under /public. Until the file exists, a styled placeholder is shown instead. */
  image: string;
  /** Optional one-line note shown in the viewer. */
  note?: string;
};

// Placeholders: replace with the artist's real honours and drop scans into public/certificates/.
export const certificates: Certificate[] = [
  {
    id: "c1",
    title: "Gold — Fine Art Portrait",
    issuer: "International Photography Awards",
    year: 2025,
    category: "Award",
    image: "/certificates/ipa-gold-2025.jpg",
    note: "For the series “Still Water”, shot over three monsoons in Udaipur.",
  },
  {
    id: "c2",
    title: "Quiet Rooms — Group Exhibition",
    issuer: "Jehangir Art Gallery, Mumbai",
    year: 2024,
    category: "Exhibition",
    image: "/certificates/jehangir-2024.jpg",
    note: "Twelve large-format prints and two oil studies.",
  },
  {
    id: "c3",
    title: "Certified Professional Photographer",
    issuer: "Professional Photographers of India",
    year: 2023,
    category: "Certification",
    image: "/certificates/cpp-2023.jpg",
  },
  {
    id: "c4",
    title: "Artist in Residence",
    issuer: "Kochi-Muziris Foundation",
    year: 2022,
    category: "Residency",
    image: "/certificates/kochi-residency-2022.jpg",
    note: "Six weeks of painting and street photography in Fort Kochi.",
  },
];
