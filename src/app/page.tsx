import { Suspense } from "react";
import { connection } from "next/server";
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
import { getContent } from "@/lib/content";

// The home page renders at request time from getContent(), so edits saved in the admin
// dashboard show on the next load without a rebuild.
async function HomeContent() {
  await connection();
  const c = await getContent();
  const logoSet = [...c.experience, ...c.education].map((e) => e.logo);
  return (
    <>
      <Hero hero={c.hero} />
      <main id="content" className="flex w-full flex-1 flex-col gap-12 py-10 md:gap-14">
        {/* The column widens on large screens (64 → 72 → 84rem) so wide windows aren't mostly margin. */}
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 xl:max-w-6xl 2xl:max-w-[84rem] px-[max(1.25rem,env(safe-area-inset-left))] sm:px-10 md:gap-14">
          <About profile={c.profile} />
          <Experience items={c.experience} logoSet={logoSet} />
          <Projects projects={c.projects} />
          <Skills groups={c.skills} />
          <Education items={c.education} logoSet={logoSet} />
          <Certifications items={c.certifications} />
          <GlobeSection />
        </div>
        {/* Slightly wider than the text column: the photo spread gets up to 68rem (84rem on 2xl). */}
        <PhotoSection photos={c.photos} />
        <footer className="px-5 pt-4 text-center text-xs text-muted-foreground">
          © 2026 {c.hero.name} · Built with Next.js & shadcn/ui
        </footer>
      </main>
    </>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-lvh" />}>
      <HomeContent />
    </Suspense>
  );
}
