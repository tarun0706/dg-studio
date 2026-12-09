import DslrHero from "@/components/hero/DslrHero";
import Corridor from "@/components/corridor/Corridor";
import Lightbox from "@/components/Lightbox";
import PageLoader from "@/components/PageLoader";

export default function Home() {
  return (
    <>
      <main>
        <DslrHero />
        {/* Tucked under the end of the hero's pin, so the lens iris opens onto the corridor entrance. */}
        <Corridor />
      </main>
      <Lightbox />
      <PageLoader />
    </>
  );
}
