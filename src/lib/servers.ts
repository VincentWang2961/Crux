// Server status and "which server is serving this page", for the Servers section.
// Server-only helpers; the data itself (SERVER_NODES) lives in site-data.ts.
//
// Status: preset to "operational" for every node until a status API is wired in. To connect
// one, fetch it in getServerStatuses() (cache it like uptime.ts does) and, because the result
// then depends on the clock, render the section at request time (`connection()` inside
// <Suspense>, as uptime-dots.tsx does). Nothing in the UI has to change.
//
// Current server: the node this copy of the site runs on. Each deployment can name itself
// with SERVER_ID (a SERVER_NODES id); without it, the first node with `mirror: true` is used,
// which today is Singapore, the only mirror.

import { SERVER_NODES, type ServerNode } from "@/lib/site-data";

export type ServerStatus = "operational" | "degraded" | "down" | "unknown";

export type ServerView = ServerNode & { status: ServerStatus };

export async function getServerStatuses(): Promise<Record<string, ServerStatus>> {
  return Object.fromEntries(SERVER_NODES.map((n) => [n.id, "operational" as const]));
}

export function getCurrentServerId(): string | null {
  const own = process.env.SERVER_ID;
  if (own && SERVER_NODES.some((n) => n.id === own)) return own;
  return SERVER_NODES.find((n) => n.mirror)?.id ?? null;
}

export async function getServers(): Promise<{ servers: ServerView[]; currentId: string | null }> {
  const statuses = await getServerStatuses();
  return {
    servers: SERVER_NODES.map((n) => ({ ...n, status: statuses[n.id] ?? "unknown" })),
    currentId: getCurrentServerId(),
  };
}
