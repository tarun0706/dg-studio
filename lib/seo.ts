import { site } from "./site";

/**
 * The site's public address, used for canonical links, the sitemap and share cards.
 * NEXT_PUBLIC_SITE_URL wins (set it when a custom domain is added); on Vercel the
 * production domain is picked up automatically.
 */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://dg-studio-peach.vercel.app")
).replace(/\/$/, "");

export const seo = {
  title: "DG Studio — Wedding & Portrait Photographer in Surat",
  description:
    "DG Studio by Dharmesh Gudala: wedding, pre-wedding, portrait, editorial and street photography in Surat, Gujarat. Quiet, honest photographs made to last. Book a shoot.",
  keywords: [
    "wedding photographer in Surat",
    "Surat photographer",
    "pre-wedding shoot Surat",
    "portrait photographer Surat",
    "candid wedding photography Gujarat",
    "haldi photography",
    "editorial photographer",
    "Dharmesh Gudala",
    "DG Studio",
  ],
};

/**
 * Canonical link plus share-card tags for one page. A page's own openGraph object replaces the
 * layout's, so the shared fields (site name, locale, card image) are repeated here.
 */
export function pageMeta(pathname: string, title: string, description: string) {
  const images = [{ url: "/opengraph-image", width: 1200, height: 630, alt: "DG Studio — wedding and portrait photographer in Surat" }];
  return {
    alternates: { canonical: pathname },
    openGraph: { type: "website" as const, locale: "en_IN", siteName: site.name, url: pathname, title, description, images },
    twitter: { card: "summary_large_image" as const, title, description, images },
  };
}

/** schema.org data so search engines know who, what and where the studio is. */
export const studioJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${siteUrl}/#studio`,
  name: site.name,
  description: seo.description,
  url: siteUrl,
  image: `${siteUrl}/opengraph-image`,
  logo: `${siteUrl}/apple-icon.jpg`,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Surat",
    addressRegion: "Gujarat",
    addressCountry: "IN",
  },
  areaServed: ["Surat", "Gujarat", "India"],
  knowsAbout: ["Wedding photography", "Pre-wedding photography", "Portrait photography", "Editorial photography", "Street photography"],
  founder: { "@type": "Person", name: site.artist, jobTitle: "Photographer", sameAs: [site.instagram.href] },
  sameAs: [site.instagram.href],
};
