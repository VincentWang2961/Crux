// Live uptime from UptimeRobot, for the status lights on project cards (Crux, the home lab).
// Server-only: the API key never reaches the browser.
//
// The three lights are a timeline of the last 24 hours, split into three 8-hour blocks and
// read left to right, oldest to newest: 16-24 h ago, 8-16 h ago, the last 8 hours. Each is
// coloured by how much downtime that block had:
//   green  no downtime (>= 99.9 % uptime, i.e. under half a minute down)
//   orange a short outage (>= 90 %, i.e. up to about 48 minutes down)
//   red    a long outage (< 90 %)
//
// Each card names its monitor by ID in site-data.ts (`projects[].uptime.monitor`). All of
// them are fetched in one API call, at most once per CACHE_MS per server process
// (UptimeRobot checks every 5 minutes anyway, and the free API is rate limited). Without
// UPTIMEROBOT_API_KEY, or when the API fails, getUptime() returns null and the lights are
// simply not shown.

import { getContent } from "@/lib/content";

export type UptimeLevel = "up" | "degraded" | "down";

export type UptimeSignal = {
  level: UptimeLevel;
  /** Short name of what the dot measures, e.g. "Last 24 hours". */
  label: string;
  /** What it found, in words, e.g. "99.95% uptime". */
  detail: string;
};

export type MonitorUptime = {
  /** Whether the monitor is up right now (drives the maintenance badge, not a light). */
  online: boolean;
  /** The last 24 hours as three 8-hour blocks, oldest first. */
  blocks: [UptimeSignal, UptimeSignal, UptimeSignal];
};

const API = "https://api.uptimerobot.com/v2/getMonitors";
const CACHE_MS = 5 * 60_000;
const TIMEOUT_MS = 4000;
const BLOCK = 8 * 3600; // seconds per light
const BLOCK_MIN = BLOCK / 60;
const GOOD = 99.9; // % and above: green (no real downtime)
const FAIR = 90; // % and above: orange (a short outage); below: red
const LABELS = ["16–24 hours ago", "8–16 hours ago", "Last 8 hours"] as const;

// Every monitor any card asks for (from the current content), fetched together.
const monitorIds = async () => [...new Set((await getContent()).projects.flatMap((p) => (p.uptime ? [p.uptime.monitor] : [])))];

let cache: { at: number; ids: string[]; value: Map<string, MonitorUptime> } | null = null;
let pending: Promise<Map<string, MonitorUptime>> | null = null;

const byRatio = (n: number): UptimeLevel => (n >= GOOD ? "up" : n >= FAIR ? "degraded" : "down");

function describe(ratio: number): string {
  if (ratio >= GOOD) return "No downtime";
  const mins = Math.max(1, Math.round(((100 - ratio) / 100) * BLOCK_MIN));
  const down = mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} min` : ""}`.trim();
  return `Down about ${down}`;
}

type Monitor = { id: number; status: number; custom_uptime_ranges?: string };

function toUptime(monitor: Monitor): MonitorUptime | null {
  // The API returns ranges in request order: oldest block first.
  const ratios = (monitor.custom_uptime_ranges ?? "").split("-").map(Number).filter(Number.isFinite);
  if (ratios.length !== 3) return null;
  const blocks = ratios.map((r, i) => ({ level: byRatio(r), label: LABELS[i], detail: describe(r) }));
  // UptimeRobot status: 2 up, 8 seems down (unconfirmed), 9 down, 0 paused, 1 not checked yet.
  return { online: monitor.status === 2, blocks: blocks as MonitorUptime["blocks"] };
}

async function fetchAll(key: string, ids: string[]): Promise<Map<string, MonitorUptime>> {
  // Three 8-hour blocks ending now, oldest first: [now-24h, now-16h], [now-16h, now-8h], [now-8h, now].
  const now = Math.floor(Date.now() / 1000);
  const ranges = [2, 1, 0].map((k) => `${now - BLOCK * (k + 1)}_${now - BLOCK * k}`).join("-");

  const res = await fetch(API, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "cache-control": "no-cache" },
    body: new URLSearchParams({
      api_key: key,
      format: "json",
      monitors: ids.join("-"),
      custom_uptime_ranges: ranges,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`UptimeRobot ${res.status}`);
  const data = (await res.json()) as { stat?: string; monitors?: Monitor[] };
  if (data.stat !== "ok") throw new Error("UptimeRobot error");

  const out = new Map<string, MonitorUptime>();
  for (const m of data.monitors ?? []) {
    const u = toUptime(m);
    if (u) out.set(String(m.id), u);
  }
  return out;
}

/** Uptime of one UptimeRobot monitor (by ID), or null when unknown or not configured. */
export async function getUptime(monitorId: string): Promise<MonitorUptime | null> {
  const key = process.env.UPTIMEROBOT_API_KEY;
  if (!key) return null;
  // Refetch when stale, or when a card was given a monitor the last fetch didn't include.
  if (!cache || Date.now() - cache.at >= CACHE_MS || !cache.ids.includes(monitorId)) {
    const ids = await monitorIds();
    if (!ids.includes(monitorId)) return null;
    pending ??= fetchAll(key, ids)
      .then((value) => (cache = { at: Date.now(), ids, value }).value)
      // Keep the last good reading through a brief API failure; with none yet, cache the
      // empty result too, so a down API isn't called on every request.
      .catch(() => (cache = { at: Date.now(), ids, value: cache?.value ?? new Map() }).value)
      .finally(() => (pending = null));
    await pending;
  }
  return cache?.value.get(monitorId) ?? null;
}
