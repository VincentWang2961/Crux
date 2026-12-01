// Site content as the pages render it: the defaults in site-data.ts, with every section that
// was saved from the admin dashboard taking its default's place. Server-only (node:fs).
//
// Storage: one JSON file, `content.json`, in AVAILABILITY_DATA_DIR (the `crux-data` volume in
// Docker, so edits survive rebuilds): { "sections": { "<id>": value, … } }. A section that
// isn't in the file uses its default. Writes are atomic (temp file + rename). Reads are
// cached in memory and re-read when the file's mtime changes.
//
// Pages that show content render at request time (`connection()` in page.tsx), so a save
// shows on the next page load with no rebuild.

import { promises as fs } from "node:fs";
import path from "node:path";
import { validateSection, type Errors, type SectionId, sectionById } from "@/lib/content-schema";
import {
  certifications,
  education,
  experience,
  GEAR,
  hero,
  PHOTOS,
  profile,
  projects,
  SERVER_NODES,
  skillGroups,
  weeklyAvailability,
  type CertificationItem,
  type EducationItem,
  type ExperienceItem,
  type GearItem,
  type Photo,
  type Project,
  type ServerNode,
  type SkillGroup,
  type WeeklyAvailability,
} from "@/lib/site-data";

export type SiteContent = {
  hero: typeof hero;
  profile: typeof profile;
  experience: ExperienceItem[];
  projects: Project[];
  skills: SkillGroup[];
  education: EducationItem[];
  certifications: CertificationItem[];
  gear: GearItem[];
  servers: ServerNode[];
  photos: Photo[];
  weekly: WeeklyAvailability;
};

export const DEFAULT_CONTENT: SiteContent = {
  hero,
  profile,
  experience,
  projects,
  skills: skillGroups,
  education,
  certifications,
  gear: GEAR,
  servers: SERVER_NODES,
  photos: PHOTOS,
  weekly: weeklyAvailability,
};

type Stored = { sections: Partial<Record<SectionId, unknown>>; updated?: Partial<Record<SectionId, string>> };

export const dataDir = () => process.env.AVAILABILITY_DATA_DIR ?? path.join(process.cwd(), "data");
const file = () => path.join(dataDir(), "content.json");

let cache: { mtime: number; stored: Stored } | null = null;

async function readStored(): Promise<Stored> {
  try {
    const { mtimeMs } = await fs.stat(file());
    if (cache && cache.mtime === mtimeMs) return cache.stored;
    const parsed = JSON.parse(await fs.readFile(file(), "utf8"));
    const stored: Stored = {
      sections: parsed?.sections && typeof parsed.sections === "object" ? parsed.sections : {},
      updated: parsed?.updated ?? {},
    };
    cache = { mtime: mtimeMs, stored };
    return stored;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return { sections: {}, updated: {} };
    console.error("content.json unreadable, using defaults:", e);
    return { sections: {}, updated: {} };
  }
}

async function writeStored(stored: Stored) {
  await fs.mkdir(dataDir(), { recursive: true });
  const tmp = `${file()}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(stored, null, 2));
  await fs.rename(tmp, file());
  cache = null;
}

/** The content the site shows now. */
export async function getContent(): Promise<SiteContent> {
  const { sections } = await readStored();
  return { ...DEFAULT_CONTENT, ...(sections as Partial<SiteContent>) };
}

/** For the dashboard: what is shown, the defaults, and which sections are customised (with when). */
export async function getContentState() {
  const stored = await readStored();
  return {
    content: await getContent(),
    defaults: DEFAULT_CONTENT,
    updated: Object.fromEntries(Object.keys(stored.sections).map((k) => [k, stored.updated?.[k as SectionId] ?? ""])),
  };
}

/** Validate and store one section. Returns the field errors when it is invalid. */
export async function saveSection(id: SectionId, value: unknown): Promise<{ errors: Errors } | { value: unknown }> {
  const section = sectionById(id);
  if (!section) return { errors: { _: "Unknown section." } };
  const result = validateSection(section, value);
  if (Object.keys(result.errors).length) return { errors: result.errors };
  const stored = await readStored();
  await writeStored({
    sections: { ...stored.sections, [id]: result.value },
    updated: { ...stored.updated, [id]: new Date().toISOString() },
  });
  return { value: result.value };
}

/** Drop a section's saved copy, so it shows its default again. */
export async function resetSection(id: SectionId) {
  const stored = await readStored();
  const sections = { ...stored.sections };
  const updated = { ...stored.updated };
  delete sections[id];
  delete updated[id];
  await writeStored({ sections, updated });
}
