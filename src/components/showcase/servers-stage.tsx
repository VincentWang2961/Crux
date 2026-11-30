"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ServerStatus, ServerView } from "@/lib/servers";
import { cn } from "@/lib/utils";
import { MatrixGlobe, type GlobeControl } from "./matrix-globe";

// The Servers section's scroll-driven stage (see AGENTS.md → "Servers").
//
// One number, `progress` (0 → 1), drives everything, Apple-style: each element maps its own
// slice of it through an easing curve, so the motion is tied to the scroll and runs backwards
// when you scroll back up.
// - Large screens (the `stage` variant in globals.css: ≥ 64rem wide, ≥ 40rem tall, motion OK):
//   the stage (36rem tall) is pinned in the middle of the viewport inside a track 130svh longer,
//   so there is no empty band above it before it pins. progress runs from the track's top
//   entering the viewport (0) to 1; the pin starts around 0.4:
//     0 → 0.4      the globe grows from 85 % and fades in from 30 %, centred on the page
//     0 → 0.6      it spins in and tilts onto the current server (matrix-globe.tsx)
//     0.42 → 0.66  it slides left to make room for the list
//     0.45 → 0.70  the current server lights up ("connected")
//     0.52 → 0.90  the summary, the stats and then each server row fade and slide in
//     0.90 → 1     hold
// - Phones, tablets and short windows: no pin. The globe's progress follows its own position in
//   the viewport (spin-in, growth, highlight), and each block below fades up as it is reached.
// - Reduced motion: everything is shown in its final state; nothing is tied to the scroll.
// Hovering or focusing a server row turns the globe to that server; leaving turns it back.

export const STAGE_QUERY = "(min-width: 64rem) and (min-height: 40rem) and (prefers-reduced-motion: no-preference)";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - (1 - x) ** 3;
const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
/** Progress through [from, to], eased. */
const span = (p: number, from: number, to: number, ease = easeOut) => ease(clamp01((p - from) / (to - from)));

const STATUS: Record<ServerStatus, { label: string; color: string }> = {
  operational: { label: "Operational", color: "var(--color-green-500)" },
  degraded: { label: "Degraded", color: "var(--color-orange-500)" },
  down: { label: "Down", color: "var(--color-red-500)" },
  unknown: { label: "Unknown", color: "var(--color-neutral-400)" },
};

const coord = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(2)}°${v >= 0 ? pos : neg}`;

export function ServersStage({ servers, currentId }: { servers: ServerView[]; currentId: string | null }) {
  const track = useRef<HTMLDivElement>(null);
  const globeCol = useRef<HTMLDivElement>(null);
  const globeBox = useRef<HTMLDivElement>(null);
  const control = useRef<GlobeControl>({ progress: 0, focusId: null });
  const [pinnedFocus, setPinnedFocus] = useState<string | null>(null);

  const current = servers.find((s) => s.id === currentId) ?? null;
  const operational = servers.filter((s) => s.status === "operational").length;
  const mirrors = servers.filter((s) => s.mirror).length;
  const regions = new Set(servers.map((s) => s.country)).size;

  useEffect(() => {
    const root = track.current;
    const col = globeCol.current;
    const box = globeBox.current;
    if (!root || !col || !box) return;
    const stage = window.matchMedia(STAGE_QUERY);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Distance from the globe column's centre to the page centre: the globe starts there.
    let shift = 0;
    const measure = () => {
      const r = root.getBoundingClientRect();
      const c = col.getBoundingClientRect();
      shift = r.left + r.width / 2 - (c.left + c.width / 2);
    };

    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const list = Array.from(root.querySelectorAll<HTMLElement>("[data-stage-item]"));

      if (reduced.matches) {
        control.current.progress = 1;
        box.style.transform = "";
        box.style.opacity = "";
        for (const el of list) {
          el.style.opacity = "";
          el.style.transform = "";
        }
        return;
      }

      if (stage.matches) {
        const r = root.getBoundingClientRect();
        const p = clamp01((vh - r.top) / r.height);
        control.current.progress = p;
        const grow = span(p, 0, 0.4);
        const slide = span(p, 0.42, 0.66, easeInOut);
        box.style.transform = `translate3d(${(shift * (1 - slide)).toFixed(1)}px,0,0) scale(${(0.85 + 0.15 * grow).toFixed(4)})`;
        box.style.opacity = (0.3 + 0.7 * span(p, 0, 0.22)).toFixed(3);
        list.forEach((el, i) => {
          const q = span(p, 0.52 + i * 0.045, 0.66 + i * 0.045);
          el.style.opacity = q.toFixed(3);
          el.style.transform = `translate3d(${(28 * (1 - q)).toFixed(1)}px,0,0)`;
        });
      } else {
        const g = box.getBoundingClientRect();
        const p = clamp01((vh - g.top) / (vh * 1.05));
        control.current.progress = p;
        const grow = span(p, 0, 0.5);
        box.style.transform = `scale(${(0.88 + 0.12 * grow).toFixed(4)})`;
        box.style.opacity = (0.3 + 0.7 * span(p, 0, 0.3)).toFixed(3);
        for (const el of list) {
          const top = el.getBoundingClientRect().top;
          const q = span(vh * 0.98 - top, 0, vh * 0.22);
          el.style.opacity = q.toFixed(3);
          el.style.transform = `translate3d(0,${(16 * (1 - q)).toFixed(1)}px,0)`;
        }
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      schedule();
    };

    measure();
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    stage.addEventListener("change", onResize);
    reduced.addEventListener("change", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      stage.removeEventListener("change", onResize);
      reduced.removeEventListener("change", onResize);
    };
  }, []);

  const focus = (id: string | null) => {
    control.current.focusId = id ?? pinnedFocus;
  };
  const toggle = (id: string) => {
    const next = pinnedFocus === id ? null : id;
    setPinnedFocus(next);
    control.current.focusId = next;
  };

  // Scroll-animated blocks carry `data-stage-item`; their DOM order sets their slice of progress.
  const item = { "data-stage-item": "", style: { willChange: "transform, opacity" } as CSSProperties };

  return (
    <div ref={track} className="relative stage:h-[calc(36rem+130svh)]">
      <div className="stage:sticky stage:top-[calc(50svh-18rem)] stage:flex stage:h-[36rem] stage:items-center">
        <div className="grid w-full items-center gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
          <div ref={globeCol} className="flex justify-center">
            <div ref={globeBox} className="w-full max-w-[460px] origin-center lg:max-w-[560px]" style={{ willChange: "transform, opacity" }}>
              <MatrixGlobe nodes={servers} currentId={currentId} control={control} />
            </div>
          </div>

          <div className="min-w-0">
            {current && (
              <div {...item}>
                <p className="font-mono text-xs text-muted-foreground">Connected via</p>
                <p className="mt-1 flex items-baseline gap-2.5 text-3xl font-semibold tracking-tight sm:text-4xl">
                  {current.name}
                  <span className="font-mono text-sm font-normal tracking-normal text-muted-foreground">{current.code}</span>
                </p>
                <p className="mt-2 text-sm text-muted-foreground">This page is served from the {current.name} mirror.</p>
              </div>
            )}

            <dl {...item} className="mt-7 grid grid-cols-3 gap-4 border-t pt-5">
              {[
                [String(regions), regions === 1 ? "Country" : "Countries"],
                [String(mirrors), mirrors === 1 ? "Mirror" : "Mirrors"],
                [`${operational}/${servers.length}`, "Operational"],
              ].map(([value, label]) => (
                <div key={label} className="flex flex-col-reverse gap-1">
                  <dt className="font-mono text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</dd>
                </div>
              ))}
            </dl>

            <ul aria-label="Servers" className="mt-6">
              {servers.map((s) => {
                const st = STATUS[s.status];
                const isCurrent = s.id === currentId;
                return (
                  <li key={s.id} {...item} className="border-b first:border-t">
                    <button
                      type="button"
                      aria-pressed={pinnedFocus === s.id}
                      aria-label={`${s.name}, ${s.country}: ${st.label}${isCurrent ? ", serving this page" : ""}. Show on the globe.`}
                      onPointerEnter={(e) => e.pointerType === "mouse" && focus(s.id)}
                      onPointerLeave={(e) => e.pointerType === "mouse" && focus(null)}
                      onFocus={() => focus(s.id)}
                      onBlur={() => focus(null)}
                      onClick={() => toggle(s.id)}
                      className={cn(
                        "group grid w-full grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-3 py-3.5 text-left transition-colors duration-(--dur-1) ease-move hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:px-1",
                        pinnedFocus === s.id && "bg-muted/40",
                      )}
                    >
                      <span className="font-mono text-sm font-medium">{s.code}</span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium">{s.name}</span>
                          {isCurrent && (
                            <span className="shrink-0 rounded-full bg-foreground px-2 py-px font-mono text-[0.625rem] tracking-wide text-background uppercase">
                              Connected
                            </span>
                          )}
                          {s.mirror && !isCurrent && (
                            <span className="shrink-0 rounded-full border px-2 py-px font-mono text-[0.625rem] tracking-wide text-muted-foreground uppercase">
                              Mirror
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {s.country}
                          <span className="hidden font-mono sm:inline">
                            {" · "}
                            {coord(s.lat, "N", "S")} {coord(s.lon, "E", "W")}
                          </span>
                        </span>
                      </span>
                      <span className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span
                          aria-hidden
                          className={cn("size-2 rounded-full", s.status === "operational" && "server-dot")}
                          style={{ background: st.color, "--c": st.color } as CSSProperties}
                        />
                        {st.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
