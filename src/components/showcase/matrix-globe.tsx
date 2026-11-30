"use client";

import { useEffect, useRef, type RefObject } from "react";
import {
  LAND_GRID_COLS,
  LAND_GRID_ROWS,
  LAND_GRID_STEP,
  LAND_MASK_BASE64,
} from "@/lib/land-mask";
import type { LabelPlacement } from "@/lib/site-data";

// Minimal dotted globe showing where the servers are (style reference: the "Region: Earth"
// globe on cloudflare.com, rendered monochrome). Canvas 2D, no three.js.
//
// - A translucent sphere: the far side's land shows through faintly (bigger, softer dots
//   behind the surface), so it reads as a glass ball rather than a disc.
// - Land only, as a dense field of tiny dots on a Fibonacci (golden-angle spiral) lattice:
//   near-uniform spacing with no rings, seams or pole artefacts. No ocean dots.
// - Dots get more opaque towards the limb (rim), which gives the sphere depth.
// - Nodes: white badges with a dark border and a name pill. The *current* node (the server
//   serving this page) is inked in, with a double pulse and a "connected" pill.
// - Follows the site theme (light / dark palette, read from <html class="dark"> each frame).
//
// The view is driven from outside through `control` (servers-stage.tsx):
// - `progress` 0 → 1 as the section scrolls in: the globe spins in from 110° away and tilts
//   up onto the focused node (ease-out), and the current node's highlight grows in.
// - `focusId`: the node to face (hovering a row in the list); null → the current node.
// The view eases towards that target every frame, so scrolling and hovering feel smooth.
// It never turns on its own: at rest it stays still on the focused node, so it doesn't pull the
// eye away from the text. Dragging spins it by hand; after a pause it eases back.
//
// Draw order (back to front): ground shadow → far-side dots → sphere → near-side dots →
// [future: node-to-node link arcs] → node markers → labels.

const DEG = Math.PI / 180;

// Dots
const DOT_SPACING = 1.0 * DEG; // angular distance between neighbouring dots
const DOT_SIZE = 0.3; // dot radius as a fraction of DOT_SPACING (< 0.5 → gaps)
const ALPHA_CENTER = 0.35; // dot opacity facing the viewer
const ALPHA_LIMB = 1; // dot opacity at the rim
const ALPHA_LEVELS = 8;
const BACK_ALPHA = 0.34; // far-side dots, before the sphere veils them
const BACK_SIZE = 1.35; // far-side dots are a little bigger: they read as out of focus

// Motion
const INTRO_SPIN = 110 * DEG; // how far round the globe starts before scrolling in
const INTRO_TILT = 28 * DEG;
const INTRO_END = 0.6; // progress at which the spin-in is complete
const FOLLOW = 7; // 1/s, how fast the view eases towards its target
const IDLE_RESUME_MS = 2500;
const RETURN = 1.6; // 1/s, how fast a hand spin drifts back after the pause
const MIN_PITCH = -1.2;
const MAX_PITCH = 1.2;

type Palette = {
  sphereInner: string;
  sphereOuter: string;
  rim: string;
  land: string; // rgb triplet
  shadow: string; // rgba at the shadow's centre
  node: string;
  nodeBorder: string;
  ring: string; // rgb triplet
  labelBg: string;
  labelBorder: string;
  labelText: string;
  leader: string;
  currentBg: string;
  currentText: string;
};

const LIGHT: Palette = {
  sphereInner: "rgba(252,252,252,0.62)",
  sphereOuter: "rgba(222,222,222,0.62)",
  rim: "rgba(0,0,0,0.12)",
  land: "85,85,85",
  shadow: "rgba(0,0,0,0.16)",
  node: "#ffffff",
  nodeBorder: "#3a3a3a",
  ring: "40,40,40",
  labelBg: "rgba(255,255,255,0.92)",
  labelBorder: "rgba(0,0,0,0.14)",
  labelText: "#262626",
  leader: "rgba(30,30,30,0.45)",
  currentBg: "rgba(18,18,18,0.92)",
  currentText: "#ffffff",
};

const DARK: Palette = {
  sphereInner: "rgba(52,52,52,0.55)",
  sphereOuter: "rgba(20,20,20,0.55)",
  rim: "rgba(255,255,255,0.14)",
  land: "205,205,205",
  shadow: "rgba(0,0,0,0.55)",
  node: "#151515",
  nodeBorder: "#e5e5e5",
  ring: "235,235,235",
  labelBg: "rgba(28,28,28,0.92)",
  labelBorder: "rgba(255,255,255,0.18)",
  labelText: "#e5e5e5",
  leader: "rgba(235,235,235,0.45)",
  currentBg: "rgba(245,245,245,0.95)",
  currentText: "#111111",
};

export type GlobeNode = { id: string; name: string; lat: number; lon: number; label: LabelPlacement };
export type GlobeControl = { progress: number; focusId: string | null };

type Vec3 = [number, number, number];

function toVec(lat: number, lon: number): Vec3 {
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
}

function landLookup() {
  const bin = atob(LAND_MASK_BASE64);
  return (latRad: number, lonRad: number) => {
    const lat = latRad / DEG;
    const lon = lonRad / DEG;
    const r = Math.min(LAND_GRID_ROWS - 1, Math.max(0, Math.floor((90 - lat) / LAND_GRID_STEP)));
    const c = Math.min(LAND_GRID_COLS - 1, Math.max(0, Math.floor((lon + 180) / LAND_GRID_STEP)));
    const k = r * LAND_GRID_COLS + c;
    return ((bin.charCodeAt(k >> 3) >> (k & 7)) & 1) === 1;
  };
}

// Land dots on a Fibonacci sphere lattice; returns a flat array of unit vectors.
// N is chosen so each dot covers the area of a hexagonal cell with DOT_SPACING pitch.
function buildLandDots(): Float32Array {
  const isLand = landLookup();
  const n = Math.round((4 * Math.PI) / ((Math.sqrt(3) / 2) * DOT_SPACING * DOT_SPACING));
  const golden = Math.PI * (3 - Math.sqrt(5));
  const pts: number[] = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * i + 1) / n;
    const lat = Math.asin(y);
    const lon = (((i * golden) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    if (isLand(lat, lon)) pts.push(...toVec(lat, lon));
  }
  return new Float32Array(pts);
}

const LABEL_DIR: Record<LabelPlacement, [number, number]> = {
  ne: [1, -1],
  nw: [-1, -1],
  se: [1, 1],
  sw: [-1, 1],
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutCubic = (x: number) => 1 - (1 - x) ** 3;
/** Shortest signed angle from a to b. */
const angleTo = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function MatrixGlobe({
  nodes: nodeList,
  currentId,
  control,
  className,
}: {
  nodes: GlobeNode[];
  currentId: string | null;
  control: RefObject<GlobeControl>;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const land = buildLandDots();
    const nodes = nodeList.map((node) => ({ ...node, v: toVec(node.lat * DEG, node.lon * DEG) }));
    const home = nodes.find((n) => n.id === currentId) ?? nodes[0];

    // Canvas can't resolve CSS variables, so read the page's (sans-serif) font stack.
    const fontFamily = getComputedStyle(canvas).fontFamily || "sans-serif";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Where the scroll and the focus want the camera, and where it is now.
    const target = () => {
      const c = control.current;
      const p = reducedMotion ? 1 : clamp01(c?.progress ?? 0);
      const focus = nodes.find((n) => n.id === c?.focusId) ?? home;
      const e = easeOutCubic(clamp01(p / INTRO_END));
      return {
        yaw: -focus.lon * DEG + (1 - e) * INTRO_SPIN,
        pitch: Math.max(MIN_PITCH, Math.min(MAX_PITCH, -focus.lat * DEG * 0.6 - 0.12 - (1 - e) * INTRO_TILT)),
        highlight: reducedMotion ? 1 : clamp01((p - 0.45) / 0.25),
        focusId: focus.id,
      };
    };
    const first = target();
    let yaw = first.yaw;
    let pitch = first.pitch;
    let highlight = first.highlight;
    // Hand spin on top of the target view.
    let handYaw = 0;
    let handPitch = 0;
    let velocity = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let lastInteraction = -Infinity;

    let width = 0;
    let height = 0;
    let dpr = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Rotation: yaw around the polar (Y) axis, then pitch around X. Result in `out`.
    let cy = 1, sy = 0, cp = 1, sp = 0;
    const out = new Float32Array(3);
    const rotate = (v: ArrayLike<number>, o: number) => {
      const x = v[o], y = v[o + 1], z = v[o + 2];
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      out[0] = x1;
      out[1] = y * cp - z1 * sp;
      out[2] = y * sp + z1 * cp;
    };

    // Leaves room round the ball for the name pills (less on narrow screens, where the pills
    // are kept inside the canvas instead).
    const radiusOf = () => Math.min(width, height) * (width < 480 ? 0.42 : 0.37);

    const pill = (x: number, y: number, w: number, h: number) => {
      ctx.beginPath();
      ctx.roundRect(x, y - h / 2, w, h, h / 2);
    };

    const draw = (t: number, viewYaw: number, viewPitch: number, focusId: string) => {
      const pal = document.documentElement.classList.contains("dark") ? DARK : LIGHT;
      cy = Math.cos(viewYaw); sy = Math.sin(viewYaw);
      cp = Math.cos(viewPitch); sp = Math.sin(viewPitch);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const R = radiusOf();
      const ox = width / 2;
      const oy = height / 2;

      // Ground shadow: a soft ellipse under the ball (a drop shadow would show through it).
      ctx.save();
      ctx.translate(ox, oy + R * 1.1);
      ctx.scale(1, 0.12);
      const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.8);
      sh.addColorStop(0, pal.shadow);
      sh.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Far side: bigger, fainter dots, seen through the sphere.
      const r = DOT_SIZE * DOT_SPACING * R;
      const back = new Path2D();
      const rb = r * BACK_SIZE;
      for (let o = 0; o < land.length; o += 3) {
        rotate(land, o);
        if (out[2] > 0) continue;
        const px = ox + out[0] * R;
        const py = oy - out[1] * R;
        back.moveTo(px + rb, py);
        back.arc(px, py, rb, 0, Math.PI * 2);
      }
      ctx.fillStyle = `rgba(${pal.land},${BACK_ALPHA})`;
      ctx.fill(back);

      // The translucent sphere.
      const grad = ctx.createRadialGradient(ox - R * 0.3, oy - R * 0.35, R * 0.05, ox, oy, R);
      grad.addColorStop(0, pal.sphereInner);
      grad.addColorStop(1, pal.sphereOuter);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ox, oy, R, 0, Math.PI * 2);
      ctx.fill();

      // Near side, batched by opacity level (more opaque towards the rim).
      const paths = Array.from({ length: ALPHA_LEVELS }, () => new Path2D());
      for (let o = 0; o < land.length; o += 3) {
        rotate(land, o);
        const z = out[2];
        if (z <= 0) continue;
        const px = ox + out[0] * R;
        const py = oy - out[1] * R;
        const level = Math.min(ALPHA_LEVELS - 1, Math.floor((1 - z) * ALPHA_LEVELS));
        const path = paths[level];
        path.moveTo(px + r, py);
        path.arc(px, py, r, 0, Math.PI * 2);
      }
      for (let i = 0; i < ALPHA_LEVELS; i++) {
        const k = (i + 0.5) / ALPHA_LEVELS;
        const a = ALPHA_CENTER + (ALPHA_LIMB - ALPHA_CENTER) * k * k;
        ctx.fillStyle = `rgba(${pal.land},${a.toFixed(3)})`;
        ctx.fill(paths[i]);
      }

      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ox, oy, R, 0, Math.PI * 2);
      ctx.stroke();

      // [Future] SERVER_LINKS: draw great-circle arcs between nodes here, so they sit
      // above the land but below node markers and labels.

      // Nodes. Far-side nodes show as a faint dot through the glass.
      const phase = reducedMotion ? 0.35 : (t % 2400) / 2400;
      for (const node of nodes) {
        rotate(node.v, 0);
        const px = ox + out[0] * R;
        const py = oy - out[1] * R;
        if (out[2] <= 0.02) {
          ctx.fillStyle = `rgba(${pal.ring},0.3)`;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        const s = Math.max(0.4, out[2]);
        const current = node.id === home.id;
        const lit = current ? highlight : node.id === focusId ? 1 : 0;

        // Pulse: one ring for every node, a second, offset ring for the current one.
        const rings = current ? [phase, (phase + 0.5) % 1] : [phase];
        for (const ph of rings) {
          const ringR = (6 + (16 + 8 * lit) * ph) * s;
          ctx.strokeStyle = `rgba(${pal.ring},${((0.45 + 0.25 * lit) * (1 - ph)).toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Badge: white with a dark border; the current node fills with ink as it lights up.
        ctx.fillStyle = pal.node;
        ctx.beginPath();
        ctx.arc(px, py, (6 + lit) * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.nodeBorder;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = pal.nodeBorder;
        ctx.beginPath();
        ctx.arc(px, py, (2 + 2.5 * (current ? lit : 0)) * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Labels, in each node's preferred quadrant. The current node's pill is inverted and
      // says "connected"; the focused one is drawn at full strength.
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      for (const node of nodes) {
        rotate(node.v, 0);
        if (out[2] <= 0.12) continue;
        const px = ox + out[0] * R;
        const py = oy - out[1] * R;
        const [dx, dy] = LABEL_DIR[node.label];
        const current = node.id === home.id;
        const focused = node.id === focusId;
        const ex = px + dx * 20;
        const ey = py + dy * 18;
        const padX = 9;
        const h = 22;
        const text = current ? `${node.name} · connected` : node.name;
        ctx.font = `${current ? 600 : 500} 12px ${fontFamily}`;
        const w = ctx.measureText(text).width + padX * 2;
        // Keep the pill inside the canvas; the leader line still points at the node.
        const bx = Math.min(width - w - 2, Math.max(2, dx > 0 ? ex : ex - w));

        const facing = Math.min(1, (out[2] - 0.12) * 5);
        const strength = current ? 0.25 + 0.75 * highlight : focused ? 1 : 0.8;
        ctx.globalAlpha = facing * strength;
        ctx.strokeStyle = pal.leader;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + dx * 6, py + dy * 6);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // The current node's pill cross-fades from the plain style to the inverted one as it
        // lights up.
        const ink = current ? easeOutCubic(highlight) : 0;
        if (ink < 1) {
          ctx.globalAlpha = facing * strength * (1 - ink);
          ctx.fillStyle = pal.labelBg;
          ctx.strokeStyle = pal.labelBorder;
          pill(bx, ey, w, h);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = pal.labelText;
          ctx.fillText(text, bx + padX, ey + 0.5);
        }
        if (ink > 0) {
          ctx.globalAlpha = facing * strength * ink;
          ctx.fillStyle = pal.currentBg;
          pill(bx, ey, w, h);
          ctx.fill();
          ctx.fillStyle = pal.currentText;
          ctx.fillText(text, bx + padX, ey + 0.5);
        }
        ctx.globalAlpha = 1;
      }
    };

    let raf = 0;
    let prev = performance.now();
    let running = false;
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - prev) / 1000);
      prev = t;
      const goal = target();
      const k = reducedMotion ? 1 : 1 - Math.exp(-FOLLOW * dt);
      yaw += angleTo(yaw, goal.yaw) * k;
      pitch += (goal.pitch - pitch) * k;
      highlight += (goal.highlight - highlight) * k;

      if (!dragging) {
        if (Math.abs(velocity) > 0.0001) {
          handYaw += velocity;
          velocity *= 0.94; // inertia after a drag
        } else if (t - lastInteraction > IDLE_RESUME_MS) {
          const back = reducedMotion ? 1 : 1 - Math.exp(-RETURN * dt);
          handYaw = Math.atan2(Math.sin(handYaw), Math.cos(handYaw)) * (1 - back);
          handPitch *= 1 - back;
        }
      }
      const viewPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, pitch + handPitch));
      draw(t, yaw + handYaw, viewPitch, goal.focusId);
      raf = requestAnimationFrame(loop);
    };
    // Only animate while on screen.
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        prev = performance.now();
        raf = requestAnimationFrame(loop);
      } else if (!entry.isIntersecting && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(canvas);

    const onDown = (e: PointerEvent) => {
      dragging = true;
      velocity = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const R = radiusOf();
      const dx = (e.clientX - lastX) / R;
      const dy = (e.clientY - lastY) / R;
      lastX = e.clientX;
      lastY = e.clientY;
      handYaw += dx;
      handPitch += dy;
      velocity = dx;
      lastInteraction = performance.now();
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      lastInteraction = performance.now();
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, [nodeList, currentId, control]);

  return (
    <canvas
      ref={canvasRef}
      // touch-pan-y: on phones a vertical swipe still scrolls the page; sideways spins the globe.
      className={`aspect-square w-full cursor-grab touch-pan-y select-none active:cursor-grabbing ${className ?? ""}`}
      role="img"
      aria-label={`Server locations: ${nodeList.map((n) => n.name).join(", ")}`}
    />
  );
}
