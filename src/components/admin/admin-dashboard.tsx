"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AvailabilityWindow } from "@/lib/availability";
import { SECTIONS, type SectionId } from "@/lib/content-schema";
import { cn } from "@/lib/utils";
import { AvailabilityEditor } from "./availability-editor";
import { SectionEditor, useContentDrafts } from "./content-editor";

// The admin dashboard (/admin): every editable part of the site in one place.
// - Left (a pick-list on phones): the content sections in page order, then the availability
//   painter. A dot marks unsaved changes; "edited" marks a section saved from here (it no
//   longer follows the default in site-data.ts).
// - The open section is in the URL hash (#projects), so a reload or a bookmark comes back to it.
// - Leaving the page with unsaved changes asks first.

type Tab = SectionId | "availability";

export function AdminDashboard({
  content,
  defaults,
  updated: initialUpdated,
  availability,
}: {
  content: Record<SectionId, unknown>;
  defaults: Record<SectionId, unknown>;
  updated: Record<string, string>;
  availability: AvailabilityWindow;
}) {
  const router = useRouter();
  const { state, setState, dirtyIds } = useContentDrafts(content);
  const [updated, setUpdated] = useState<Record<string, string | undefined>>(initialUpdated);
  const [tab, setTab] = useState<Tab>("hero");

  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (h === "availability" || SECTIONS.some((s) => s.id === h)) setTab(h as Tab);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  useEffect(() => {
    if (!dirtyIds.length) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyIds.length]);

  const go = (t: Tab) => {
    setTab(t);
    history.replaceState(null, "", `#${t}`);
    window.scrollTo({ top: 0 });
  };

  async function logout() {
    if (dirtyIds.length && !confirm("You have unsaved changes. Log out anyway?")) return;
    await fetch("/api/admin/login", { method: "DELETE" }).catch(() => null);
    router.push("/");
  }

  const section = SECTIONS.find((s) => s.id === tab);
  const items: { id: Tab; label: string }[] = [...SECTIONS.map((s) => ({ id: s.id as Tab, label: s.label })), { id: "availability", label: "Availability (by date)" }];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <p className="font-mono text-xs text-muted-foreground">$ crux admin</p>
          <h1 className="text-lg font-semibold tracking-tight">Dashboard</h1>
        </div>
        <div className="flex items-center gap-4 text-sm">
          {dirtyIds.length > 0 && <span className="text-xs text-amber-700 dark:text-amber-400">{dirtyIds.length === 1 ? "1 unsaved section" : `${dirtyIds.length} unsaved sections`}</span>}
          <Link href="/" className="underline-offset-4 hover:underline">
            View site
          </Link>
          <button type="button" onClick={logout} className="underline-offset-4 hover:underline">
            Log out
          </button>
        </div>
      </header>

      {/* Phones: a pick-list. */}
      <label className="flex flex-col gap-1 text-sm md:hidden">
        <span className="text-xs text-muted-foreground">Section</span>
        <select className="rounded-md border bg-background px-3 py-2" value={tab} onChange={(e) => go(e.target.value as Tab)}>
          {items.map((it) => (
            <option key={it.id} value={it.id}>
              {it.label}
              {dirtyIds.includes(it.id as SectionId) ? " •" : ""}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Sections" className="hidden md:block">
          <ul className="sticky top-6 flex flex-col gap-0.5">
            {items.map((it) => {
              const dirty = dirtyIds.includes(it.id as SectionId);
              const edited = it.id !== "availability" && updated[it.id] !== undefined;
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    aria-current={tab === it.id ? "page" : undefined}
                    onClick={() => go(it.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm",
                      tab === it.id ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    <span className="truncate">{it.label}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {edited && <span className="font-mono text-[0.625rem] text-muted-foreground uppercase">edited</span>}
                      {dirty && <span aria-label="unsaved changes" className="size-2 rounded-full bg-amber-500" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0">
          {section ? (
            <SectionEditor
              key={section.id}
              section={section}
              st={state[section.id]}
              update={(next) => setState((prev) => ({ ...prev, [section.id]: { ...prev[section.id], ...next } }))}
              defaults={defaults[section.id]}
              customised={updated[section.id] !== undefined ? updated[section.id] || "saved" : null}
              onSaved={(when) =>
                setUpdated((prev) => {
                  const next = { ...prev };
                  if (when) next[section.id] = when;
                  else delete next[section.id];
                  return next;
                })
              }
            />
          ) : (
            <AvailabilityEditor data={availability} embedded />
          )}
        </div>
      </div>
    </div>
  );
}
