/** Studio details shared by the navbar, footer, contact page and lightbox. The email is still a placeholder. */
export const site = {
  name: "DG Studio",
  artist: "Dharmesh Gudala",
  email: "hello@example.com",
  location: "Surat, Gujarat, India",
  instagram: { handle: "@d_captures12", href: "https://www.instagram.com/d_captures12" },
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/d_captures12" },
    { label: "Email", href: "mailto:hello@example.com" },
  ],
} as const;

export const navLinks = [
  { label: "Works", href: "/" },
  { label: "About & Honors", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

/** Services offered on the inquiry form; also accepted as `?type=` on /contact. */
export const services = ["Portrait Shoot", "Editorial", "Commercial", "Art Commission", "Print Inquiry"] as const;
export type Service = (typeof services)[number];

/** Link to the inquiry form with the service (and optionally a work) pre-selected. */
export function inquiryHref(type: Service, work?: string) {
  const params = new URLSearchParams({ type });
  if (work) params.set("work", work);
  return `/contact?${params.toString()}`;
}
