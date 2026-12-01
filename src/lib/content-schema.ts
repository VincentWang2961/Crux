// What the admin dashboard can edit, described once and used twice:
// - the dashboard (components/admin/content-editor.tsx) draws a form from it;
// - the write API (api/content) validates and cleans every save against it.
// Client-safe: no Node imports. Defaults live in site-data.ts, storage in content.ts.
//
// To make a new field editable: add it to the type in site-data.ts, to the section's fields
// below, and use it in the component. Nothing else is needed.

import {
  CONTACT_ICONS,
  GEAR_ARTS,
  GEAR_GROUPS,
  LABEL_PLACEMENTS,
  ORG_LOGO_KEYS,
  SKILL_ICONS,
  WEEKDAYS,
} from "@/lib/site-data";

type Base = { key: string; label: string; help?: string };
export type Field =
  | (Base & {
      type: "text";
      required?: boolean;
      multiline?: boolean;
      max?: number;
      placeholder?: string;
      /** RegExp source the value must match (when not empty). */
      pattern?: string;
      patternHint?: string;
      /** An image path: the dashboard offers an upload button that also fills the parent's width / height. */
      image?: boolean;
    })
  | (Base & { type: "number"; required?: boolean; min?: number; max?: number; step?: number })
  | (Base & { type: "boolean" })
  | (Base & { type: "select"; options: readonly string[]; required?: boolean })
  /** A list of strings: one per line, or (multiline) one box per item. */
  | (Base & { type: "strings"; multiline?: boolean; max?: number; maxItems?: number })
  | (Base & { type: "object"; fields: Field[]; optional?: boolean })
  | (Base & { type: "list"; fields: Field[]; itemLabel: string; titleKeys: string[]; maxItems?: number });

export type Section = {
  id: SectionId;
  label: string;
  /** Where it shows on the home page, for the "view on site" link. */
  anchor: string;
  help: string;
  /** The section's value is this object's fields (kind "object") or a list of these items. */
  kind: "object" | "list";
  fields: Field[];
  itemLabel?: string;
  titleKeys?: string[];
};

export const SECTION_IDS = [
  "hero",
  "profile",
  "experience",
  "projects",
  "skills",
  "education",
  "certifications",
  "gear",
  "servers",
  "photos",
  "weekly",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

const TIME = { pattern: "^(([01]\\d|2[0-3]):(00|30)|24:00)$", patternHint: "HH:MM on the hour or half hour, 24:00 allowed" };
const URL_OR_PATH = { pattern: "^(https?://|mailto:|/)", patternHint: "starts with https://, mailto: or /" };
const DATE = { pattern: "^\\d{4}-\\d{2}-\\d{2}$", patternHint: "YYYY-MM-DD" };

const imageFields = (what: string): Field[] => [
  { type: "text", key: "src", label: "Image", required: true, image: true, ...URL_OR_PATH, help: `Upload a JPEG, PNG or WebP, or give a path under public/ (e.g. /${what}/name.jpg).` },
  { type: "text", key: "alt", label: "Description (alt text)", required: true, multiline: true, max: 300, help: "What the picture shows, for screen readers." },
  { type: "number", key: "width", label: "Width (px)", required: true, min: 1, help: "Filled in by the upload; sets the aspect ratio." },
  { type: "number", key: "height", label: "Height (px)", required: true, min: 1 },
];

const blockFields: Field[] = [
  { type: "text", key: "start", label: "From", required: true, ...TIME },
  { type: "text", key: "end", label: "Until", required: true, ...TIME },
  { type: "select", key: "status", label: "Status", options: ["available", "limited", "unavailable"], required: true },
  { type: "text", key: "note", label: "Note", max: 80 },
];

const detailSectionFields: Field[] = [
  { type: "text", key: "title", label: "Heading", required: true, max: 80 },
  { type: "strings", key: "items", label: "Points", multiline: true, max: 400, help: "One box per bullet point." },
];

export const SECTIONS: Section[] = [
  {
    id: "hero",
    label: "Hero",
    anchor: "/",
    help: "The first screen: greeting, name, the three role lines and the short intro.",
    kind: "object",
    fields: [
      { type: "text", key: "greeting", label: "Greeting", required: true, max: 30 },
      { type: "text", key: "name", label: "Name", required: true, max: 40, help: "Typing admin@… over it on the site opens this dashboard." },
      { type: "strings", key: "roles", label: "Roles", maxItems: 4, max: 40, help: "One per line, shown after “>”." },
      { type: "text", key: "intro", label: "Intro", required: true, multiline: true, max: 400 },
      { type: "object", key: "links", label: "Links", fields: [{ type: "text", key: "github", label: "GitHub URL", ...URL_OR_PATH }] },
    ],
  },
  {
    id: "profile",
    label: "About",
    anchor: "/#about",
    help: "The About section: paragraphs, highlight tags, the portrait and the contact links.",
    kind: "object",
    fields: [
      { type: "strings", key: "intro", label: "Paragraphs", multiline: true, maxItems: 5, max: 1200, help: "Up to three short paragraphs read best." },
      { type: "strings", key: "tags", label: "Highlight tags", maxItems: 6, max: 40, help: "One per line; four at most look best." },
      {
        type: "object",
        key: "portrait",
        label: "Portrait",
        optional: true,
        help: "Turn off to show a quiet placeholder instead.",
        fields: [
          ...imageFields("portrait"),
          { type: "text", key: "position", label: "Focal point", placeholder: "50% 50%", help: "CSS object-position for the 3:4 crop, e.g. “50% 30%”." },
          { type: "strings", key: "place", label: "Place (back of the card)", maxItems: 3, max: 60, help: "One per line; the first is the headline." },
          { type: "text", key: "taken", label: "Date taken", ...DATE },
        ],
      },
      {
        type: "list",
        key: "contacts",
        label: "Contacts",
        itemLabel: "contact",
        titleKeys: ["label", "value"],
        fields: [
          { type: "select", key: "icon", label: "Icon", options: CONTACT_ICONS, required: true },
          { type: "text", key: "label", label: "Label", required: true, max: 30 },
          { type: "text", key: "value", label: "Shown as", required: true, max: 80 },
          { type: "text", key: "href", label: "Link", required: true, ...URL_OR_PATH },
          { type: "text", key: "lang", label: "Language of the value", max: 10, help: "Only if it isn't English, e.g. “zh”." },
        ],
      },
    ],
  },
  {
    id: "experience",
    label: "Experience",
    anchor: "/#experience",
    help: "Jobs, newest first. The order here is the order on the page.",
    kind: "list",
    itemLabel: "role",
    titleKeys: ["role", "org"],
    fields: [
      { type: "text", key: "role", label: "Role", required: true, max: 80 },
      { type: "text", key: "org", label: "Organisation", required: true, max: 80 },
      { type: "select", key: "logo", label: "Logo", options: ORG_LOGO_KEYS, required: true, help: "New logos need a file in public/logos/ and a re-measure (see AGENTS.md)." },
      { type: "text", key: "place", label: "Place · type", required: true, max: 80 },
      { type: "text", key: "period", label: "Period", required: true, max: 40, placeholder: "Oct 2025 – Present" },
      { type: "text", key: "note", label: "Note line", max: 160 },
      { type: "text", key: "summary", label: "Summary", required: true, multiline: true, max: 500 },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    anchor: "/#projects",
    help: "Featured projects show on the page; the rest fold under “Show more”. A project with details opens into a panel.",
    kind: "list",
    itemLabel: "project",
    titleKeys: ["name", "kind"],
    fields: [
      { type: "text", key: "name", label: "Name", required: true, max: 60 },
      { type: "text", key: "kind", label: "Kind", required: true, max: 80, placeholder: "Personal portfolio website" },
      { type: "text", key: "period", label: "Period", required: true, max: 30 },
      { type: "text", key: "grade", label: "Grade", max: 40 },
      { type: "boolean", key: "featured", label: "Featured (shown without unfolding; keep it to four)" },
      { type: "text", key: "summary", label: "Card summary", required: true, multiline: true, max: 400 },
      { type: "strings", key: "stack", label: "Stack badges", maxItems: 8, max: 30, help: "One per line." },
      { type: "text", key: "href", label: "Card link", ...URL_OR_PATH, help: "Only used when the project has no details panel." },
      {
        type: "object",
        key: "uptime",
        label: "Uptime lights",
        optional: true,
        help: "Three status lights from UptimeRobot.",
        fields: [
          { type: "text", key: "monitor", label: "UptimeRobot monitor ID", required: true, pattern: "^\\d+$", patternHint: "digits only" },
          { type: "text", key: "subject", label: "Spoken name", required: true, max: 40, placeholder: "Website" },
          { type: "boolean", key: "maintenance", label: "Show “Under maintenance” while it is down" },
        ],
      },
      {
        type: "object",
        key: "details",
        label: "Details panel",
        optional: true,
        fields: [
          { type: "object", key: "image", label: "Photo", optional: true, fields: imageFields("projects") },
          { type: "text", key: "overview", label: "Overview", required: true, multiline: true, max: 1200 },
          { type: "list", key: "sections", label: "Sections", itemLabel: "section", titleKeys: ["title"], fields: detailSectionFields },
          { type: "strings", key: "stack", label: "Stack", maxItems: 16, max: 40, help: "One per line." },
          {
            type: "list",
            key: "links",
            label: "Links",
            itemLabel: "link",
            titleKeys: ["label"],
            fields: [
              { type: "text", key: "label", label: "Label", required: true, max: 40 },
              { type: "text", key: "href", label: "URL", required: true, ...URL_OR_PATH },
            ],
          },
          {
            type: "list",
            key: "morePages",
            label: "Extra pages",
            help: "Only when one page can't hold it all; turns the panel into a pager.",
            itemLabel: "page",
            titleKeys: ["label"],
            fields: [
              { type: "text", key: "label", label: "Tab label", required: true, max: 30 },
              { type: "list", key: "sections", label: "Sections", itemLabel: "section", titleKeys: ["title"], fields: detailSectionFields },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "skills",
    label: "Skills",
    anchor: "/#skills",
    help: "Rows of icon chips. Pick the closest icon for each skill.",
    kind: "list",
    itemLabel: "group",
    titleKeys: ["area"],
    fields: [
      { type: "text", key: "area", label: "Group name", required: true, max: 40 },
      {
        type: "list",
        key: "items",
        label: "Skills",
        itemLabel: "skill",
        titleKeys: ["name"],
        fields: [
          { type: "text", key: "name", label: "Name", required: true, max: 40 },
          { type: "select", key: "icon", label: "Icon", options: SKILL_ICONS, required: true },
        ],
      },
    ],
  },
  {
    id: "education",
    label: "Education",
    anchor: "/#education",
    help: "Degrees, newest first.",
    kind: "list",
    itemLabel: "degree",
    titleKeys: ["degree", "org"],
    fields: [
      { type: "text", key: "degree", label: "Degree", required: true, max: 100 },
      { type: "text", key: "org", label: "Institution", required: true, max: 100 },
      { type: "select", key: "logo", label: "Logo", options: ORG_LOGO_KEYS, required: true },
      { type: "text", key: "place", label: "Place", required: true, max: 60 },
      { type: "text", key: "period", label: "Period", required: true, max: 30 },
      { type: "text", key: "detail", label: "Detail line", required: true, max: 160 },
      { type: "text", key: "summary", label: "Summary", required: true, multiline: true, max: 500 },
    ],
  },
  {
    id: "certifications",
    label: "Certifications",
    anchor: "/#certifications",
    help: "Newest first.",
    kind: "list",
    itemLabel: "certification",
    titleKeys: ["name", "issuer"],
    fields: [
      { type: "text", key: "name", label: "Name", required: true, max: 120 },
      { type: "text", key: "issuer", label: "Issuer", required: true, max: 80 },
      { type: "select", key: "logo", label: "Logo", options: ORG_LOGO_KEYS, required: true },
      { type: "text", key: "date", label: "Date", required: true, max: 20, placeholder: "Jul 2025" },
      { type: "text", key: "note", label: "Note", max: 80 },
    ],
  },
  {
    id: "gear",
    label: "Setup: devices",
    anchor: "/setup",
    help: "The devices on the Setup page, in order. Group puts a device under Development or Gaming; Drawing picks its line art.",
    kind: "list",
    itemLabel: "device",
    titleKeys: ["name", "group"],
    fields: [
      { type: "text", key: "name", label: "Name", required: true, max: 60 },
      { type: "text", key: "kind", label: "What it is", required: true, max: 60, placeholder: "Two-bay NAS" },
      { type: "select", key: "group", label: "Group", options: GEAR_GROUPS, required: true, help: "dev = Development, gaming = Gaming." },
      { type: "select", key: "art", label: "Drawing", options: GEAR_ARTS, required: true },
      {
        type: "list",
        key: "specs",
        label: "Specs",
        itemLabel: "spec",
        titleKeys: ["label", "value"],
        maxItems: 6,
        fields: [
          { type: "text", key: "label", label: "Label", required: true, max: 24 },
          { type: "text", key: "value", label: "Value", required: true, max: 80 },
        ],
      },
    ],
  },
  {
    id: "servers",
    label: "Setup: servers",
    anchor: "/setup#servers",
    help: "Points on the globe and rows in the server list. Mark the servers that host a copy of the site as mirrors.",
    kind: "list",
    itemLabel: "server",
    titleKeys: ["code", "name"],
    fields: [
      { type: "text", key: "id", label: "ID", required: true, pattern: "^[a-z0-9-]+$", patternHint: "lower-case letters, digits and dashes", help: "Stable; SERVER_ID on a deployment refers to it." },
      { type: "text", key: "code", label: "Code", required: true, max: 5, placeholder: "SIN" },
      { type: "text", key: "name", label: "City", required: true, max: 40 },
      { type: "text", key: "country", label: "Country", required: true, max: 40 },
      { type: "number", key: "lat", label: "Latitude", required: true, min: -90, max: 90, step: 0.01 },
      { type: "number", key: "lon", label: "Longitude", required: true, min: -180, max: 180, step: 0.01 },
      { type: "select", key: "label", label: "Label corner on the globe", options: LABEL_PLACEMENTS, required: true },
      { type: "boolean", key: "mirror", label: "Mirror (hosts a copy of this site)" },
    ],
  },
  {
    id: "photos",
    label: "Photos",
    anchor: "/#photos",
    help: "Photography & Travel. Upload a photo or point at one in public/photos/.",
    kind: "list",
    itemLabel: "photo",
    titleKeys: ["place"],
    fields: [
      ...imageFields("photos"),
      { type: "text", key: "place", label: "Place", required: true, max: 80 },
      { type: "text", key: "date", label: "Date", max: 30 },
    ],
  },
  {
    id: "weekly",
    label: "Weekly availability",
    anchor: "/",
    help: "The standing week behind the availability pill (Perth time). Any time not covered is available. Days painted in the Availability tab override it for that date.",
    kind: "object",
    fields: WEEKDAYS.map(
      (day): Field => ({
        type: "list",
        key: day,
        label: day[0].toUpperCase() + day.slice(1),
        itemLabel: "block",
        titleKeys: ["start", "end", "status"],
        fields: blockFields,
      }),
    ),
  },
];

// ---- Validation ----------------------------------------------------------------------
//
// Cleans as it checks: strings are trimmed, empty optional values are dropped, unknown keys
// are dropped, booleans are kept only when true. Errors are keyed by path ("2.details.overview").

export type Errors = Record<string, string>;
type Json = unknown;

const isObj = (v: Json): v is Record<string, Json> => typeof v === "object" && v !== null && !Array.isArray(v);

function cleanFields(fields: Field[], value: Json, path: string, errors: Errors): Record<string, Json> {
  const src = isObj(value) ? value : {};
  if (!isObj(value)) errors[path || "_"] = "Expected an object.";
  const out: Record<string, Json> = {};
  for (const f of fields) {
    const v = cleanField(f, src[f.key], path ? `${path}.${f.key}` : f.key, errors);
    if (v !== undefined) out[f.key] = v;
  }
  return out;
}

function cleanField(f: Field, v: Json, path: string, errors: Errors): Json {
  switch (f.type) {
    case "text": {
      const s = typeof v === "string" ? v.trim() : v == null ? "" : String(v);
      if (!s) {
        if (f.required) errors[path] = "Required.";
        return undefined;
      }
      if (f.max && s.length > f.max) errors[path] = `At most ${f.max} characters (now ${s.length}).`;
      else if (f.pattern && !new RegExp(f.pattern).test(s)) errors[path] = f.patternHint ? `Use ${f.patternHint}.` : "Invalid format.";
      return s;
    }
    case "number": {
      if (v === "" || v == null) {
        if (f.required) errors[path] = "Required.";
        return undefined;
      }
      const n = typeof v === "number" ? v : Number(v);
      if (!Number.isFinite(n)) errors[path] = "Must be a number.";
      else if (f.min !== undefined && n < f.min) errors[path] = `At least ${f.min}.`;
      else if (f.max !== undefined && n > f.max) errors[path] = `At most ${f.max}.`;
      return n;
    }
    case "boolean":
      return v === true ? true : undefined;
    case "select": {
      if (v === "" || v == null) {
        if (f.required) errors[path] = "Required.";
        return undefined;
      }
      if (!f.options.includes(String(v))) errors[path] = `Pick one of: ${f.options.join(", ")}.`;
      return String(v);
    }
    case "strings": {
      const arr = (Array.isArray(v) ? v : []).map((x) => (typeof x === "string" ? x.trim() : "")).filter(Boolean);
      if (f.maxItems && arr.length > f.maxItems) errors[path] = `At most ${f.maxItems} items.`;
      arr.forEach((s, i) => {
        if (f.max && s.length > f.max) errors[`${path}.${i}`] = `At most ${f.max} characters (now ${s.length}).`;
      });
      return arr;
    }
    case "object": {
      if (v == null) {
        if (!f.optional) errors[path] = "Required.";
        return undefined;
      }
      return cleanFields(f.fields, v, path, errors);
    }
    case "list": {
      const arr = Array.isArray(v) ? v : [];
      if (v != null && !Array.isArray(v)) errors[path] = "Expected a list.";
      if (f.maxItems && arr.length > f.maxItems) errors[path] = `At most ${f.maxItems} items.`;
      return arr.map((item, i) => cleanFields(f.fields, item, `${path}.${i}`, errors));
    }
  }
}

/** Validate and clean one section's value. */
export function validateSection(section: Section, value: Json): { value: Json; errors: Errors } {
  const errors: Errors = {};
  let out: Json;
  if (section.kind === "list") {
    if (!Array.isArray(value)) return { value: [], errors: { _: "Expected a list." } };
    out = value.map((item, i) => cleanFields(section.fields, item, String(i), errors));
  } else {
    out = cleanFields(section.fields, value, "", errors);
  }
  // Cross-field rules.
  if (section.id === "servers" && Array.isArray(out)) {
    const seen = new Set<string>();
    (out as { id?: string }[]).forEach((s, i) => {
      if (s.id && seen.has(s.id)) errors[`${i}.id`] = "Each server needs its own ID.";
      if (s.id) seen.add(s.id);
    });
  }
  if (section.id === "weekly" && isObj(out)) {
    for (const day of WEEKDAYS) {
      const blocks = ((out[day] as { start: string; end: string }[]) ?? []).map((b, i) => ({ ...b, i }));
      for (const b of blocks) if (b.start && b.end && b.start >= b.end) errors[`${day}.${b.i}.end`] = "Must be after “From”.";
      const sorted = [...blocks].sort((a, b) => (a.start < b.start ? -1 : 1));
      for (let k = 1; k < sorted.length; k++)
        if (sorted[k - 1].end > sorted[k].start) errors[`${day}.${sorted[k].i}.start`] = "Overlaps another block.";
    }
  }
  return { value: out, errors };
}

export const sectionById = (id: string) => SECTIONS.find((s) => s.id === id);
