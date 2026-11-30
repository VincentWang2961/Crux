// Server status and "which server is serving this page", for the Servers section.
// Server-only helpers; the nodes come from getContent() (defaults: SERVER_NODES in site-data.ts).
//
// Status: preset to "operational" for every node until a status API is wired in. To connect
// one, fetch it in getServerStatuses() (cache it like uptime.ts does) and, because the result
// then depends on the clock, render the section at request time (`connection()` inside
// <Suspense>, as uptime-dots.tsx does). Nothing in the UI has to change.
//
// Current server: the node this copy of the site runs on. Each deployment can name itself
// with SERVER_ID (a SERVER_NODES id); without it, the first node with `mirror: true` is used,
// which today is Singapore, the only mirror.

import { getContent } from "@/lib/content";
import type { ServerNode } from "@/lib/site-data";

export type ServerStatus = "operational" | "degraded" | "down" | "unknown";

export type ServerView = ServerNode & { status: ServerStatus };

export async function getServerStatuses(nodes: ServerNode[]): Promise<Record<string, ServerStatus>> {
  return Object.fromEntries(nodes.map((n) => [n.id, "operational" as const]));
}

export function getCurrentServerId(nodes: ServerNode[]): string | null {
  const own = process.env.SERVER_ID;
  if (own && nodes.some((n) => n.id === own)) return own;
  return nodes.find((n) => n.mirror)?.id ?? null;
}

export async function getServers(): Promise<{ servers: ServerView[]; currentId: string | null }> {
  const nodes = (await getContent()).servers;
  const statuses = await getServerStatuses(nodes);
  return {
    servers: nodes.map((n) => ({ ...n, status: statuses[n.id] ?? "unknown" })),
    currentId: getCurrentServerId(nodes),
  };
}
