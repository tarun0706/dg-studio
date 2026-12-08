import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Showcase from "@/components/showcase/Showcase";
import GalleryGrid from "@/components/GalleryGrid";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Showcase />
        <GalleryGrid />
      </main>
      <footer id="contact" className="border-t border-line">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-16 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div>
            <p className="text-[11px] tracking-[0.2em] text-muted uppercase">Commissions &amp; prints</p>
            <a
              href="mailto:hello@example.com"
              className="mt-3 block font-serif text-4xl transition-colors hover:text-muted sm:text-6xl"
            >
              hello@example.com
            </a>
          </div>
          <p className="text-xs text-muted">© 2026 DG Studio</p>
        </div>
      </footer>
    </>
  );
}
