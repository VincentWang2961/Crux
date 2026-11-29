"use client";

import { useId, useRef, useState, type ReactNode, type TransitionEvent } from "react";
import { ChevronDown } from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";

// The projects beyond the featured four, folded away under a "Show N more projects" button.
// - Unfolding grows the region from 0 to its natural height (a grid-template-rows 0fr → 1fr
//   transition, so no height is ever measured), while the cards fade and rise in one after
//   another (`--j`). Folding runs it backwards, faster and without the stagger.
// - While folded the region is `inert`, so its cards are out of the tab order and the
//   accessibility tree. The button carries aria-expanded / aria-controls.
// - Folding while scrolled down into the extra cards first brings the section back into view,
//   so the page doesn't jump out from under the reader.
// - Styles: `.project-more*` in globals.css. Reduced motion: opens and closes instantly.
// The cards themselves are server-rendered children; only the folding lives here.

export function ProjectMore({ count, children }: { count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Clip only while moving or folded, so open cards keep their hover shadows.
  const [settled, setSettled] = useState(false);
  const region = useRef<HTMLDivElement>(null);
  const id = useId();

  const toggle = () => {
    setSettled(false);
    if (open) {
      const top = region.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) {
        region.current
          ?.closest("section")
          ?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      }
    } else if (prefersReducedMotion()) {
      setSettled(true);
    }
    setOpen(!open);
  };

  const onEnd = (e: TransitionEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && e.propertyName === "grid-template-rows" && open) setSettled(true);
  };

  return (
    <>
      <div
        ref={region}
        id={id}
        role="region"
        aria-label="More projects"
        data-open={open}
        inert={!open}
        onTransitionEnd={onEnd}
        className="project-more grid"
      >
        <div className={settled ? "min-h-0" : "min-h-0 overflow-hidden"}>
          <div className="grid gap-4 pt-4 sm:grid-cols-2">{children}</div>
        </div>
      </div>

      <div className="mt-5 flex justify-center">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
          className="group inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm text-muted-foreground transition-colors duration-(--dur-1) ease-move hover:bg-muted/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {open ? "Show fewer projects" : `Show ${count} more project${count === 1 ? "" : "s"}`}
          <ChevronDown
            aria-hidden
            className="size-4 transition-transform duration-(--dur-3) ease-move group-aria-expanded:rotate-180"
          />
        </button>
      </div>
    </>
  );
}
