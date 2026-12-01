"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Draws each device in as it scrolls into view: every descendant with `data-draw` gets
// `data-drawn` the first time a quarter of it is on screen, and the CSS in globals.css
// (`.device-art`) runs its strokes from nothing to whole, one after another.
// The hidden start state applies only with scripting on and motion allowed, so without JS (or
// with reduced motion) the drawings are simply there.
export function DrawIn({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const items = Array.from(ref.current?.querySelectorAll<HTMLElement>("[data-draw]") ?? []);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.drawn = "";
          io.unobserve(e.target);
        }
      },
      { threshold: 0.25 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
