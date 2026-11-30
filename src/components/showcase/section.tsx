import type { ReactNode } from "react";

// Shared frame for the CV sections between the hero and the globe. On `lg` and up the
// title sits in a narrow left column; below that (phones, iPad portrait) it stacks above
// the content, so the content keeps the full width instead of losing 12 rem to the title. The mono
// "$ command" line echoes the terminal style of the hero.
export function Section({
  id,
  command,
  title,
  children,
}: {
  id: string;
  command: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid scroll-mt-8 gap-5 border-t pt-8 md:pt-10 lg:grid-cols-[10rem_1fr] lg:gap-10 2xl:grid-cols-[12rem_1fr] 2xl:gap-14"
    >
      <SectionHeader id={id} command={command} title={title} />
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** The "$ command" line and title, shared by Section and full-width sections. */
export function SectionHeader({ id, command, title }: { id: string; command: string; title: string }) {
  return (
    // `.reveal` only animates inside a <Reveal> (reveal.tsx); elsewhere it does nothing.
    <header className="reveal">
      <p aria-hidden className="font-mono text-xs text-muted-foreground">
        $ {command}
      </p>
      <h2 id={`${id}-title`} className="mt-1 text-lg font-semibold tracking-tight">
        {title}
      </h2>
    </header>
  );
}
