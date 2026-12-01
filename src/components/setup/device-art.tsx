import type { GearArt } from "@/lib/site-data";
import { cn } from "@/lib/utils";

// Line drawings of the devices on the Setup page: plain outlines on a 240 × 160 grid, no fills.
// Every stroke is a <path> with pathLength="1", so the draw-in (globals.css, `.device-art`)
// can run each one from 0 to 1 with stroke-dashoffset, whatever its real length. (<rect> and
// <circle> are avoided because some browsers ignore pathLength on them.)
// Strokes come in three tones: the body ("o"), the details ("d", quieter) and lights ("l",
// the status green, which fades in once the lines are drawn).

type Tone = "o" | "d" | "l";
type Stroke = [d: string, tone: Tone];

/** Rounded rectangle. */
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
/** Ellipse (a circle when ry is left out). */
const ell = (cx: number, cy: number, rx: number, ry = rx) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;

const ART: Record<GearArt, Stroke[]> = {
  // MacBook Pro 14: lid with the notch, a few lines of code on screen, the base with its thumb scoop.
  laptop: [
    [rr(42, 16, 156, 102, 7), "o"],
    ["M22 120h196v4a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8z", "o"],
    [rr(49, 23, 142, 88, 3), "d"],
    ["M110 23v4a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-4", "d"],
    ["M104 120v2a2 2 0 0 0 2 2h28a2 2 0 0 0 2-2v-2", "d"],
    ["M60 42h34", "d"],
    ["M68 52h58", "d"],
    ["M68 62h40", "d"],
    ["M76 72h52", "d"],
    ["M68 82h24", "d"],
    ["M60 92h16", "d"],
  ],
  // Desktop tower seen through its glass side: CPU cooler, four DIMMs, a long graphics card, PSU shroud.
  desktop: [
    [rr(68, 8, 104, 142, 6), "o"],
    ["M80 150v4M160 150v4", "o"],
    [rr(77, 17, 86, 124, 3), "d"],
    [ell(106, 50, 16), "d"],
    [ell(106, 50, 7), "d"],
    ["M132 30v38M137 30v38M142 30v38M147 30v38", "d"],
    [rr(84, 84, 72, 18, 3), "o"],
    [ell(103, 93, 5), "d"],
    [ell(127, 93, 5), "d"],
    ["M77 116h86", "d"],
    ["M84 128h20", "d"],
    ["M156 128a2 2 0 1 0 0.01 0", "l"],
  ],
  // Quest 3, front on: visor, the three camera pods, side and top straps.
  headset: [
    [rr(44, 54, 152, 62, 28), "o"],
    ["M44 86C26 86 18 72 22 56", "d"],
    ["M196 86c18 0 26-14 22-30", "d"],
    ["M62 54C82 24 158 24 178 54", "d"],
    [rr(68, 66, 22, 38, 11), "o"],
    [rr(109, 66, 22, 38, 11), "o"],
    [rr(150, 66, 22, 38, 11), "o"],
    [ell(79, 77, 4), "d"],
    [ell(79, 93, 4), "d"],
    [ell(120, 85, 5), "d"],
    [ell(161, 77, 4), "d"],
    [ell(161, 93, 4), "d"],
  ],
  // DS220+, front on: two drive trays with vents and latches, status lights and the power button.
  nas: [
    [rr(66, 18, 108, 128, 6), "o"],
    [rr(78, 30, 38, 94, 3), "d"],
    [rr(124, 30, 38, 94, 3), "d"],
    ["M88 46h18M88 54h18M88 62h18", "d"],
    ["M134 46h18M134 54h18M134 62h18", "d"],
    [rr(87, 108, 20, 8, 2), "d"],
    [rr(133, 108, 20, 8, 2), "d"],
    [ell(156, 134, 4), "d"],
    ["M84 134a2 2 0 1 0 0.01 0", "l"],
    ["M94 134a2 2 0 1 0 0.01 0", "l"],
  ],
  // Raspberry Pi 5 from above: board and mounting holes, GPIO header, SoC, RAM, RP1, the ports.
  sbc: [
    [rr(28, 26, 176, 112, 8), "o"],
    [ell(39, 37, 3.5), "d"],
    [ell(193, 37, 3.5), "d"],
    [ell(39, 127, 3.5), "d"],
    [ell(193, 127, 3.5), "d"],
    [rr(54, 32, 122, 12, 2), "d"],
    ["M58 38h114", "d"],
    [rr(64, 62, 36, 36, 3), "o"],
    [rr(71, 69, 22, 22, 2), "d"],
    [rr(110, 66, 30, 28, 2), "d"],
    [rr(150, 82, 20, 20, 2), "d"],
    [rr(190, 54, 26, 22, 2), "o"],
    [rr(190, 82, 26, 22, 2), "o"],
    [rr(188, 110, 28, 22, 2), "o"],
    [rr(50, 132, 14, 9, 2), "d"],
    [rr(78, 132, 12, 9, 2), "d"],
    [rr(100, 132, 12, 9, 2), "d"],
    ["M44 116a2 2 0 1 0 0.01 0", "l"],
  ],
  // Xbox Series X, three-quarter view: the tower, its top vent, power button and disc slot.
  console: [
    ["M78 32h70v118H78z", "o"],
    ["M78 32l22-18h70l-22 18", "o"],
    ["M148 32l22-18v118l-22 18", "o"],
    [ell(124, 23, 26, 6), "d"],
    [ell(124, 23, 16, 3.5), "d"],
    ["M138 54v72", "d"],
    [ell(138, 134, 2), "d"],
    [ell(90, 44, 3.5), "d"],
    ["M90 44a1 1 0 1 0 0.01 0", "l"],
  ],
};

const TONE: Record<Tone, string> = {
  o: "text-foreground/80",
  d: "text-muted-foreground/70",
  l: "device-light text-emerald-500",
};

/** A device, drawn in outline. Decorative: the name and specs sit next to it. */
export function DeviceArt({ art, className }: { art: GearArt; className?: string }) {
  const strokes = ART[art] ?? ART.laptop;
  return (
    <svg
      viewBox="0 0 240 160"
      aria-hidden
      fill="none"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("device-art", className)}
    >
      {strokes.map(([d, tone], i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          stroke="currentColor"
          strokeWidth={tone === "l" ? 4 : undefined}
          className={TONE[tone]}
          style={{ "--n": i } as React.CSSProperties}
        />
      ))}
    </svg>
  );
}
