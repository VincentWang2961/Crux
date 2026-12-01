import type { GearArt } from "@/lib/site-data";
import { cn } from "@/lib/utils";

// Line drawings of the devices on the Setup page: plain outlines on a 240 × 160 grid, no fills,
// each traced from photos of the real device (proportions, ports and controls where they really are).
// Every stroke is a <path> with pathLength="1", so the draw-in (globals.css, `.device-art`)
// can run each one from 0 to 1 with stroke-dashoffset, whatever its real length. (<rect> and
// <circle> are avoided because some browsers ignore pathLength on them.)
// Strokes come in three tones: the body ("o"), the details ("d", quieter) and lights ("l",
// the status green, which fades in once the lines are drawn).

type Tone = "o" | "d" | "l";
/** `solid`: filled with the page colour, so it hides what is drawn behind it (ports over the board edge). */
type Stroke = [d: string, tone: Tone, solid?: true];

/** Rounded rectangle. */
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
/** Ellipse (a circle when ry is left out). */
const ell = (cx: number, cy: number, rx: number, ry = rx) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;

const ART: Record<GearArt, Stroke[]> = {
  // MacBook Pro 14 (2021-23), open, seen from the front and a little above: the lid with its thin
  // bezel and notch, then the base in perspective: keyboard between the speaker grilles, the wide
  // trackpad and the scoop in the front edge.
  laptop: [
    [rr(62, 8, 116, 78, 5), "o"],
    [rr(66, 12, 108, 70, 2), "d"],
    ["M114 12v2.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V12", "d"],
    ["M60 88h120l29 57a3 3 0 0 1-3 4H34a3 3 0 0 1-3-4z", "o"],
    ["M31 148v2a4 4 0 0 0 4 4h170a4 4 0 0 0 4-4v-2", "o"],
    ["M106 154c0-2 1-3 3-3h22c2 0 3 1 3 3", "d"],
    ["M72 93h96l6 24H66z", "d"],
    ["M70.5 99h99M69 105h102M67.5 111h105", "d"],
    ["M65 94l-5 22M68 94l-5 22", "d"],
    ["M175 94l5 22M172 94l5 22", "d"],
    ["M88 121h64l4 23H84z", "d"],
    ["M78 30h30M84 38h44M84 46h30M92 54h38M84 62h18", "d"],
  ],
  // A mid-tower through its glass side: thumbscrews on the glass, motherboard, tower cooler,
  // four DIMMs, the long graphics card with its light bar, front fans edge-on, PSU shroud.
  desktop: [
    [rr(62, 8, 116, 144, 6), "o"],
    ["M72 152v4M168 152v4", "o"],
    [rr(68, 14, 98, 132, 3), "d"],
    ["M172 18v124", "d"],
    [ell(73, 19, 1.6), "d"],
    [ell(161, 19, 1.6), "d"],
    [ell(73, 141, 1.6), "d"],
    [ell(161, 141, 1.6), "d"],
    [rr(76, 22, 64, 74, 2), "d"],
    [rr(92, 30, 26, 32, 2), "o"],
    ["M98 34v24M105 34v24M112 34v24", "d"],
    ["M124 28v34M128 28v34M132 28v34M136 28v34", "d"],
    [rr(146, 20, 9, 30, 1.5), "d"],
    [rr(146, 54, 9, 30, 1.5), "d"],
    [rr(146, 88, 9, 30, 1.5), "d"],
    [rr(74, 72, 70, 20, 2.5), "o", true],
    ["M82 82h40", "d"],
    ["M130 72v-4h8v4", "d"],
    ["M68 120h80", "d"],
    ["M78 132h24M78 137h24", "d"],
    ["M172 26a.5.5 0 1 0 .01 0", "l"],
  ],
  // Quest 3 from the front: the rounded visor and its seam, the Meta mark, three camera pills
  // (two cameras in each outer one), the side pads and the top strap.
  headset: [
    ["M90 44c2-16 12-24 30-24s28 8 30 24", "d"],
    ["M101 44c2-10 8-15 19-15s17 5 19 15", "d"],
    ["M42 64h-6a8 8 0 0 0-8 8v14a8 8 0 0 0 8 8h6", "d"],
    ["M198 64h6a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8h-6", "d"],
    [rr(38, 42, 164, 104, 42), "o"],
    [rr(45, 49, 150, 90, 36), "d"],
    ["M116 64c-1.5-2.5-5-2.5-5 0s3.5 2.5 5 0 2.5-2.5 4 0 2.5 2.5 4 0", "d"],
    [rr(75, 88, 18, 38, 9), "o"],
    [rr(111, 88, 18, 38, 9), "o"],
    [rr(147, 88, 18, 38, 9), "o"],
    [ell(84, 100, 3.5), "d"],
    [ell(84, 114, 3.5), "d"],
    [rr(115.5, 93, 9, 28, 4.5), "d"],
    [ell(156, 100, 3.5), "d"],
    [ell(156, 114, 3.5), "d"],
  ],
  // DS220+ from the front: the drive-bay cover with its model badge, and the control strip on
  // the right: five status lights (Status, LAN 1, LAN 2, Disk 1, Disk 2) with their labels,
  // the USB port, the Copy button and the power button.
  nas: [
    [rr(64, 12, 112, 138, 7), "o"],
    ["M74 150v4M166 150v4", "o"],
    ["M70 18h72a6 6 0 0 1 6 6v114a6 6 0 0 1-6 6H76a6 6 0 0 1-6-6z", "o"],
    ["M78 136h16", "d"],
    ["M154 26h8M154 37h8M154 48h8M154 59h8M154 70h8", "d"],
    ["M168 26a.5.5 0 1 0 .01 0", "l"],
    ["M168 37a.5.5 0 1 0 .01 0", "l"],
    ["M168 48a.5.5 0 1 0 .01 0", "l"],
    ["M168 59a.5.5 0 1 0 .01 0", "l"],
    ["M168 70a.5.5 0 1 0 .01 0", "l"],
    [rr(156, 94, 8, 16, 1.5), "d"],
    [rr(155, 116, 12, 9, 2), "d"],
    [rr(154, 130, 14, 13, 2.5), "o"],
    ["M161 133.5v3M158.5 135a3.5 3.5 0 1 0 5 0", "d"],
  ],
  // Raspberry Pi 5 from above, laid out from the board: GPIO header along the top, the four
  // mounting holes, wireless module, RAM, the BCM2712 under its shield, RP1, the stacked USB
  // pairs and Ethernet overhanging the right edge, USB-C, two micro-HDMI, the two camera /
  // display connectors, the PoE header and the fan connector, and the status light.
  sbc: [
    [rr(24, 30, 160, 110, 8), "o"],
    [ell(33, 39, 3.5), "d"],
    [ell(145, 39, 3.5), "d"],
    [ell(33, 131, 3.5), "d"],
    [ell(145, 131, 3.5), "d"],
    [rr(40, 33, 92, 10, 1.5), "o"],
    ["M43 38h86", "d"],
    [rr(38, 48, 21, 21, 2), "d"],
    [rr(72, 52, 30, 20, 1.5), "d"],
    [rr(70, 78, 34, 33, 2), "o"],
    ["M76 90h14M76 95h20M76 100h12", "d"],
    [rr(126, 58, 25, 24, 1.5), "d"],
    ["M150 88l6 6-6 6-6-6z", "d"],
    [rr(153, 32, 7, 9, 1), "d"],
    [rr(164, 30, 38, 27, 2), "o", true],
    [rr(170, 39, 28, 9, 1), "d"],
    [rr(164, 66, 38, 27, 2), "o", true],
    [rr(170, 75, 28, 9, 1), "d"],
    [rr(158, 103, 44, 34, 2), "o", true],
    [rr(164, 109, 32, 22, 1), "d"],
    [rr(37, 128, 18, 13, 3.5), "o", true],
    [rr(67, 130, 14, 10, 2.5), "d"],
    [rr(94, 130, 14, 10, 2.5), "d"],
    [rr(117, 106, 7, 32, 1), "d"],
    [rr(129, 106, 7, 32, 1), "d"],
    [rr(140, 113, 10, 10, 1), "d"],
    ["M24 98h-3v9h3", "d"],
    ["M31 116a.5.5 0 1 0 .01 0", "l"],
  ],
  // Xbox Series X standing, seen from the front and above: the tall square tower, its top vent
  // dished in and lit green, the Xbox button on the front, the disc slot with its eject button,
  // and a controller beside it.
  console: [
    ["M116 28h64v128h-64z", "o"],
    ["M116 28l12-16h64l-12 16", "o"],
    ["M180 28l12-16v128l-12 16", "o"],
    [ell(154, 20, 26, 5.5), "d"],
    [ell(154, 20, 15, 3), "d"],
    [ell(125, 38, 3.5), "d"],
    ["M123.5 36.5l3 3M126.5 36.5l-3 3", "d"],
    [rr(124, 106, 3, 42, 1.5), "d"],
    [ell(125.5, 99, 1.5), "d"],
    ["M46 124h28c6 0 9 4 10 9l4 14c1 5-3 8-7 6l-9-6H48l-9 6c-4 2-8-1-7-6l4-14c1-5 4-9 10-9z", "o"],
    [ell(44, 133, 3.5), "d"],
    ["M48.5 141h6M51.5 138v6", "d"],
    [ell(68, 141, 3.5), "d"],
    [ell(60, 129, 2), "d"],
    [ell(76, 129, 1.2), "d"],
    [ell(72.5, 132.5, 1.2), "d"],
    [ell(79.5, 132.5, 1.2), "d"],
    [ell(76, 136, 1.2), "d"],
    ["M144 20a.5.5 0 1 0 .01 0", "l"],
    ["M154 20a.5.5 0 1 0 .01 0", "l"],
    ["M164 20a.5.5 0 1 0 .01 0", "l"],
    ["M149 16.8a.5.5 0 1 0 .01 0", "l"],
    ["M159 16.8a.5.5 0 1 0 .01 0", "l"],
    ["M149 23.2a.5.5 0 1 0 .01 0", "l"],
    ["M159 23.2a.5.5 0 1 0 .01 0", "l"],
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
      {strokes.map(([d, tone, solid], i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          stroke="currentColor"
          strokeWidth={tone === "l" ? 3 : undefined}
          fill={solid ? "var(--background)" : undefined}
          className={TONE[tone]}
          style={{ "--n": i } as React.CSSProperties}
        />
      ))}
    </svg>
  );
}
