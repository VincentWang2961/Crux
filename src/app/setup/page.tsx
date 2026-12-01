import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { PostShell } from "@/components/posts/post-shell";
import { DeviceList } from "@/components/setup/device-list";
import { DrawIn } from "@/components/setup/draw-in";
import { GlobeSection } from "@/components/showcase/globe-section";
import { Reveal } from "@/components/showcase/reveal";
import { Section } from "@/components/showcase/section";
import { getContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "Setup · Vincent Wang",
  description: "The hardware I develop on, the servers I run and what I play on.",
};

// /setup: development hardware, the servers (the globe stage, moved here from the home page)
// and gaming. Rendered at request time from getContent(), so dashboard edits show at once.
async function SetupContent() {
  await connection();
  const { gear } = await getContent();
  const dev = gear.filter((g) => g.group === "dev");
  const gaming = gear.filter((g) => g.group === "gaming");
  return (
    <DrawIn className="flex flex-col gap-12 md:gap-14">
      {dev.length > 0 && (
        <Reveal>
          <Section id="dev" command="ls ~/setup/dev" title="Development">
            <DeviceList items={dev} />
          </Section>
        </Reveal>
      )}
      <Reveal>
        <GlobeSection />
      </Reveal>
      {gaming.length > 0 && (
        <Reveal>
          <Section id="gaming" command="ls ~/setup/gaming" title="Gaming">
            <DeviceList items={gaming} />
          </Section>
        </Reveal>
      )}
    </DrawIn>
  );
}

export default function SetupPage() {
  return (
    <PostShell crumbs={[{ label: "setup" }]} back={{ href: "/", label: "Back to home" }} wide>
      <p aria-hidden className="font-mono text-xs text-muted-foreground">
        $ ls ~/setup
      </p>
      <h1 className="mt-1 mb-2 text-2xl font-semibold tracking-tight">Setup</h1>
      <p className="mb-10 max-w-prose text-sm text-muted-foreground">
        The hardware I build and test on, the servers I run, and what I play on.
      </p>
      <Suspense fallback={<div className="min-h-svh" />}>
        <SetupContent />
      </Suspense>
    </PostShell>
  );
}
