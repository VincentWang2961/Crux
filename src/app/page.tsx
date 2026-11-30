import {
  About,
  Certifications,
  Education,
  Experience,
  Projects,
  Skills,
} from "@/components/showcase/cv-sections";
import { GlobeSection } from "@/components/showcase/globe-section";
import { Hero } from "@/components/showcase/hero";
import { PhotoSection } from "@/components/showcase/photo-section";

export default function Home() {
  return (
    <>
      <Hero />
      <main id="content" className="flex w-full flex-1 flex-col gap-12 py-10 md:gap-14">
        {/* The column widens on large screens (64 → 72 → 84rem) so wide windows aren't mostly margin. */}
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 xl:max-w-6xl 2xl:max-w-[84rem] px-[max(1.25rem,env(safe-area-inset-left))] sm:px-10 md:gap-14">
          <About />
          <Experience />
          <Projects />
          <Skills />
          <Education />
          <Certifications />
          <GlobeSection />
        </div>
        {/* Slightly wider than the text column: the photo spread gets up to 68rem (84rem on 2xl). */}
        <PhotoSection />
        <footer className="px-5 pt-4 text-center text-xs text-muted-foreground">
          © 2026 Vincent Wang · Built with Next.js & shadcn/ui
        </footer>
      </main>
    </>
  );
}
