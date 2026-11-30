"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  SECTIONS,
  validateSection,
  type Errors,
  type Field,
  type Section,
  type SectionId,
} from "@/lib/content-schema";
import { cn } from "@/lib/utils";

// The content editor (/admin → a content section). Every form is drawn from the schema in
// lib/content-schema.ts, so each section gets the same controls:
// - text, long text (auto-growing), numbers, switches, pick-lists;
// - short lists as one item per line, long ones as one box per item;
// - lists of entries as collapsible cards with move up / down, duplicate and delete;
// - image fields with an upload button that also fills in the width and height;
// - a JSON view of the whole section for bulk edits.
// Drafts are kept per section while you switch between them. Save (or Ctrl/Cmd+S) checks the
// section with the same rules the server uses, shows every problem next to its field, and
// stores it; "Reset to default" drops the saved copy. Leaving with unsaved changes asks first.

type Json = unknown;
type Obj = Record<string, Json>;
type Path = (string | number)[];

const isObj = (v: Json): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const clone = <T,>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const same = (a: Json, b: Json) => JSON.stringify(a) === JSON.stringify(b);

function setIn(root: Json, path: Path, value: Json): Json {
  if (!path.length) return value;
  const [k, ...rest] = path;
  if (Array.isArray(root)) {
    const copy = [...root];
    copy[k as number] = setIn(copy[k as number], rest, value);
    return copy;
  }
  const obj = isObj(root) ? root : {};
  const next = { ...obj, [k]: setIn(obj[k as string], rest, value) };
  if (value === undefined && !rest.length) delete next[k as string];
  return next;
}

/** A blank value for a field, for new list items and newly switched-on objects. */
function blank(f: Field): Json {
  switch (f.type) {
    case "text":
      return "";
    case "number":
      return "";
    case "boolean":
      return false;
    case "select":
      return f.required ? f.options[0] : "";
    case "strings":
      return [];
    case "object":
      return blankObject(f.fields);
    case "list":
      return [];
  }
}
const blankObject = (fields: Field[]): Obj => Object.fromEntries(fields.map((f) => [f.key, blank(f)]));

const titleOf = (item: Json, keys: string[]) =>
  keys
    .map((k) => (isObj(item) ? item[k] : ""))
    .filter((v) => typeof v === "string" && v.trim())
    .join(" · ");

const pathKey = (p: Path) => p.join(".");

// ---- Small controls -------------------------------------------------------------------

const input =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-red-500";
const smallBtn =
  "inline-flex h-7 items-center rounded-md border px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40";

function Label({ id, field, count, children }: { id: string; field: Field; count?: string; children?: ReactNode }) {
  const required = "required" in field && field.required;
  return (
    <div className="flex items-baseline justify-between gap-3">
      <label htmlFor={id} className="text-sm font-medium">
        {field.label}
        {required && <span className="text-muted-foreground"> *</span>}
      </label>
      <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
        {children}
        {count}
      </span>
    </div>
  );
}

function Help({ field, error, id }: { field: Field; error?: string; id: string }) {
  return (
    <>
      {error && (
        <p id={`${id}-err`} className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
    </>
  );
}

function AutoTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [props.value]);
  return <textarea ref={ref} rows={2} {...props} className={cn(input, "resize-y leading-relaxed", props.className)} />;
}

// ---- Fields ---------------------------------------------------------------------------

type FieldProps = {
  field: Field;
  value: Json;
  path: Path;
  errors: Errors;
  onChange: (path: Path, value: Json) => void;
  /** The parent object, for image fields that also set width / height. */
  parentPath: Path;
  parentValue: Json;
};

function FieldView(p: FieldProps) {
  const { field: f, value, path, errors, onChange } = p;
  const id = `f-${pathKey(path)}`;
  const error = errors[pathKey(path)];
  const invalid = error ? { "aria-invalid": true, "aria-describedby": `${id}-err` } : {};

  switch (f.type) {
    case "text": {
      const v = typeof value === "string" ? value : value == null ? "" : String(value);
      return (
        <div className="flex flex-col gap-1.5">
          <Label id={id} field={f} count={f.max ? `${v.length}/${f.max}` : undefined} />
          {f.multiline ? (
            <AutoTextarea id={id} value={v} placeholder={f.placeholder} onChange={(e) => onChange(path, e.target.value)} {...invalid} />
          ) : (
            <input id={id} className={input} value={v} placeholder={f.placeholder} onChange={(e) => onChange(path, e.target.value)} {...invalid} />
          )}
          {f.image && <ImageTools src={v} parent={p.parentValue} parentPath={p.parentPath} onChange={onChange} />}
          <Help field={f} error={error} id={id} />
        </div>
      );
    }
    case "number":
      return (
        <div className="flex flex-col gap-1.5">
          <Label id={id} field={f} />
          <input
            id={id}
            type="number"
            inputMode="decimal"
            className={cn(input, "max-w-48")}
            value={typeof value === "number" || typeof value === "string" ? value : ""}
            min={f.min}
            max={f.max}
            step={f.step ?? "any"}
            onChange={(e) => onChange(path, e.target.value === "" ? "" : Number(e.target.value))}
            {...invalid}
          />
          <Help field={f} error={error} id={id} />
        </div>
      );
    case "boolean":
      return (
        <div className="flex flex-col gap-1">
          <label className="flex items-center gap-2.5 text-sm">
            <input id={id} type="checkbox" className="size-4 accent-foreground" checked={value === true} onChange={(e) => onChange(path, e.target.checked)} />
            {f.label}
          </label>
          <Help field={f} error={error} id={id} />
        </div>
      );
    case "select":
      return (
        <div className="flex flex-col gap-1.5">
          <Label id={id} field={f} />
          <select id={id} className={cn(input, "max-w-72")} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(path, e.target.value)} {...invalid}>
            {!f.required && <option value="">—</option>}
            {f.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <Help field={f} error={error} id={id} />
        </div>
      );
    case "strings":
      return <StringsView {...p} field={f} id={id} error={error} />;
    case "object":
      return <ObjectView {...p} field={f} id={id} error={error} />;
    case "list":
      return <ListView {...p} field={f} id={id} error={error} />;
  }
}

function StringsView({ field: f, value, path, errors, onChange, id, error }: FieldProps & { field: Extract<Field, { type: "strings" }>; id: string; error?: string }) {
  const arr = Array.isArray(value) ? (value as string[]) : [];
  const itemErrors = arr.map((_, i) => errors[pathKey([...path, i])]).filter(Boolean);
  if (!f.multiline) {
    // One per line. Empty lines are kept while typing and dropped on save.
    const text = arr.join("\n");
    return (
      <div className="flex flex-col gap-1.5">
        <Label id={id} field={f} count={`${arr.filter((s) => s.trim()).length}${f.maxItems ? `/${f.maxItems}` : ""} items`} />
        <AutoTextarea id={id} value={text} onChange={(e) => onChange(path, e.target.value.split("\n"))} aria-invalid={Boolean(error || itemErrors.length) || undefined} />
        {[error, ...itemErrors].filter(Boolean).map((e, i) => (
          <p key={i} className="text-xs text-red-600 dark:text-red-400">
            {e}
          </p>
        ))}
        {f.help && <p className="text-xs text-muted-foreground">{f.help}</p>}
      </div>
    );
  }
  const set = (next: string[]) => onChange(path, next);
  return (
    <fieldset className="flex flex-col gap-2">
      <Label id={id} field={f} count={`${arr.length}${f.maxItems ? `/${f.maxItems}` : ""}`} />
      {arr.map((s, i) => (
        <div key={i} className="flex flex-col gap-1">
          <div className="flex gap-2">
            <AutoTextarea id={i === 0 ? id : undefined} aria-label={`${f.label} ${i + 1}`} value={s} onChange={(e) => set(arr.map((x, j) => (j === i ? e.target.value : x)))} />
            <div className="flex shrink-0 flex-col gap-1">
              <button type="button" className={smallBtn} disabled={i === 0} aria-label="Move up" onClick={() => set(move(arr, i, i - 1))}>
                ↑
              </button>
              <button type="button" className={smallBtn} disabled={i === arr.length - 1} aria-label="Move down" onClick={() => set(move(arr, i, i + 1))}>
                ↓
              </button>
              <button type="button" className={smallBtn} aria-label="Remove" onClick={() => set(arr.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
          </div>
          {errors[pathKey([...path, i])] && <p className="text-xs text-red-600 dark:text-red-400">{errors[pathKey([...path, i])]}</p>}
        </div>
      ))}
      <div>
        <button type="button" className={smallBtn} onClick={() => set([...arr, ""])} disabled={Boolean(f.maxItems && arr.length >= f.maxItems)}>
          + Add
        </button>
      </div>
      <Help field={f} error={error} id={id} />
    </fieldset>
  );
}

function move<T>(arr: T[], from: number, to: number): T[] {
  const copy = [...arr];
  const [x] = copy.splice(from, 1);
  copy.splice(to, 0, x);
  return copy;
}

function Fields({ fields, value, path, errors, onChange }: { fields: Field[]; value: Json; path: Path; errors: Errors; onChange: FieldProps["onChange"] }) {
  const obj = isObj(value) ? value : {};
  return (
    <div className="flex flex-col gap-5">
      {fields.map((f) => (
        <FieldView key={f.key} field={f} value={obj[f.key]} path={[...path, f.key]} errors={errors} onChange={onChange} parentPath={path} parentValue={obj} />
      ))}
    </div>
  );
}

function ObjectView({ field: f, value, path, errors, onChange, id, error }: FieldProps & { field: Extract<Field, { type: "object" }>; id: string; error?: string }) {
  const on = value != null;
  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border p-4">
      <legend className="px-1 text-sm font-medium">{f.label}</legend>
      {f.optional && (
        <label className="flex items-center gap-2.5 text-sm">
          <input id={id} type="checkbox" className="size-4 accent-foreground" checked={on} onChange={(e) => onChange(path, e.target.checked ? blankObject(f.fields) : undefined)} />
          Include {f.label.toLowerCase()}
        </label>
      )}
      <Help field={f} error={error} id={id} />
      {on && <Fields fields={f.fields} value={value} path={path} errors={errors} onChange={onChange} />}
    </fieldset>
  );
}

function ListView({
  field: f,
  value,
  path,
  errors,
  onChange,
  id,
  error,
}: FieldProps & { field: Extract<Field, { type: "list" }>; id: string; error?: string }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{f.label}</legend>
      <Help field={f} error={error} id={id} />
      <Items fields={f.fields} itemLabel={f.itemLabel} titleKeys={f.titleKeys} maxItems={f.maxItems} value={value} path={path} errors={errors} onChange={onChange} />
    </fieldset>
  );
}

/** A list of entries: collapsible cards with move, duplicate and delete. */
function Items({
  fields,
  itemLabel,
  titleKeys,
  maxItems,
  value,
  path,
  errors,
  onChange,
}: {
  fields: Field[];
  itemLabel: string;
  titleKeys: string[];
  maxItems?: number;
  value: Json;
  path: Path;
  errors: Errors;
  onChange: FieldProps["onChange"];
}) {
  const arr = Array.isArray(value) ? value : [];
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const set = (next: Json[], nextOpen?: Set<number>) => {
    onChange(path, next);
    if (nextOpen) setOpen(nextOpen);
  };
  const remap = (fn: (i: number) => number | null) =>
    new Set([...open].map(fn).filter((i): i is number => i !== null));
  const prefix = pathKey(path);
  const hasError = (i: number) => Object.keys(errors).some((k) => k === `${prefix ? `${prefix}.` : ""}${i}` || k.startsWith(`${prefix ? `${prefix}.` : ""}${i}.`));

  return (
    <div className="flex flex-col gap-2">
      {arr.length > 1 && (
        <div className="flex gap-2">
          <button type="button" className={smallBtn} onClick={() => setOpen(new Set(arr.map((_, i) => i)))}>
            Expand all
          </button>
          <button type="button" className={smallBtn} onClick={() => setOpen(new Set())}>
            Collapse all
          </button>
        </div>
      )}
      {arr.map((item, i) => {
        const isOpen = open.has(i) || hasError(i);
        const title = titleOf(item, titleKeys) || `New ${itemLabel}`;
        return (
          <div key={i} className={cn("rounded-lg border", hasError(i) && "border-red-500/60")}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-3 py-2">
              <button
                type="button"
                aria-expanded={isOpen}
                className="flex min-w-48 flex-1 items-center gap-2 py-1 text-left text-sm"
                onClick={() => {
                  const next = new Set(open);
                  if (next.has(i)) next.delete(i);
                  else next.add(i);
                  setOpen(next);
                }}
              >
                <span aria-hidden className="w-3 shrink-0 text-muted-foreground">
                  {isOpen ? "▾" : "▸"}
                </span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                <span className="truncate">{title}</span>
                {hasError(i) && <span className="shrink-0 text-xs text-red-600 dark:text-red-400">needs attention</span>}
              </button>
              <div className="ml-auto flex shrink-0 gap-1">
                <button type="button" className={smallBtn} disabled={i === 0} aria-label={`Move ${title} up`} onClick={() => set(move(arr, i, i - 1), remap((j) => (j === i ? i - 1 : j === i - 1 ? i : j)))}>
                  ↑
                </button>
                <button type="button" className={smallBtn} disabled={i === arr.length - 1} aria-label={`Move ${title} down`} onClick={() => set(move(arr, i, i + 1), remap((j) => (j === i ? i + 1 : j === i + 1 ? i : j)))}>
                  ↓
                </button>
                <button
                  type="button"
                  className={smallBtn}
                  aria-label={`Duplicate ${title}`}
                  disabled={Boolean(maxItems && arr.length >= maxItems)}
                  onClick={() => set([...arr.slice(0, i + 1), clone(item), ...arr.slice(i + 1)], new Set([...remap((j) => (j > i ? j + 1 : j)), i + 1]))}
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  className={cn(smallBtn, "hover:border-red-500/50 hover:text-red-600")}
                  aria-label={`Delete ${title}`}
                  onClick={() => {
                    if (titleOf(item, titleKeys) && !confirm(`Delete “${title}”?`)) return;
                    set(arr.filter((_, j) => j !== i), remap((j) => (j === i ? null : j > i ? j - 1 : j)));
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
            {isOpen && (
              <div className="border-t px-3 py-4 sm:px-4">
                <Fields fields={fields} value={item} path={[...path, i]} errors={errors} onChange={onChange} />
              </div>
            )}
          </div>
        );
      })}
      <div>
        <button
          type="button"
          className={cn(smallBtn, "h-8 px-3")}
          disabled={Boolean(maxItems && arr.length >= maxItems)}
          onClick={() => set([...arr, blankObject(fields)], new Set([...open, arr.length]))}
        >
          + Add {itemLabel}
        </button>
      </div>
    </div>
  );
}

function ImageTools({ src, parent, parentPath, onChange }: { src: string; parent: Json; parentPath: Path; onChange: FieldProps["onChange"] }) {
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setState({ busy: true });
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/admin/media", { method: "POST", body }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) return setState({ busy: false, error: data.error ?? "Upload failed." });
    // One change for all three, so none overwrites another.
    onChange(parentPath, { ...(isObj(parent) ? parent : {}), src: data.src, width: data.width, height: data.height });
    setState({ busy: false });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {src && /^(\/|https?:\/\/)/.test(src) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-16 w-auto max-w-32 rounded border bg-muted object-contain" />
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
          e.target.value = "";
        }}
      />
      <button type="button" className={cn(smallBtn, "h-8 px-3")} disabled={state.busy} onClick={() => fileRef.current?.click()}>
        {state.busy ? "Uploading…" : src ? "Replace image…" : "Upload image…"}
      </button>
      {state.error && <span className="text-xs text-red-600 dark:text-red-400">{state.error}</span>}
    </div>
  );
}

// ---- Section editor -------------------------------------------------------------------

type SectionState = { draft: Json; saved: Json; errors: Errors; tried: boolean };

export function useContentDrafts(content: Record<SectionId, Json>) {
  const [state, setState] = useState<Record<string, SectionState>>(() =>
    Object.fromEntries(SECTIONS.map((s) => [s.id, { draft: clone(content[s.id]), saved: clone(content[s.id]), errors: {}, tried: false }])),
  );
  const dirtyIds = SECTIONS.filter((s) => !same(state[s.id].draft, state[s.id].saved)).map((s) => s.id);
  return { state, setState, dirtyIds };
}

export function SectionEditor({
  section,
  st,
  update,
  defaults,
  customised,
  onSaved,
}: {
  section: Section;
  st: SectionState;
  update: (next: Partial<SectionState>) => void;
  defaults: Json;
  customised: string | null;
  onSaved: (when: string | null) => void;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"form" | "json">("form");
  const [busy, setBusy] = useState<"" | "save" | "reset">("");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState("");
  const dirty = !same(st.draft, st.saved);
  const errorCount = Object.keys(st.errors).length;

  const change = (path: Path, value: Json) => {
    const draft = setIn(st.draft, path, value);
    setMessage(null);
    update({ draft, errors: st.tried ? validateSection(section, draft).errors : st.errors });
  };

  const save = async () => {
    const local = validateSection(section, st.draft);
    if (Object.keys(local.errors).length) {
      update({ errors: local.errors, tried: true });
      setMessage({ kind: "error", text: `Fix ${Object.keys(local.errors).length === 1 ? "1 problem" : `${Object.keys(local.errors).length} problems`} before saving.` });
      return;
    }
    setBusy("save");
    const res = await fetch(`/api/content/${section.id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: st.draft }),
    }).catch(() => null);
    setBusy("");
    if (res?.status === 401) return router.push("/");
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      update({ errors: data.errors ?? {}, tried: true });
      setMessage({ kind: "error", text: data.errors ? "The server found problems; see the marked fields." : "Couldn't save. Check the connection and try again." });
      return;
    }
    update({ draft: clone(data.value), saved: clone(data.value), errors: {}, tried: false });
    onSaved(new Date().toISOString());
    setMessage({ kind: "ok", text: "Saved. It's live on the site." });
  };

  const reset = async () => {
    if (!confirm(`Reset “${section.label}” to the default from the code? Your saved version will be removed.`)) return;
    setBusy("reset");
    const res = await fetch(`/api/content/${section.id}`, { method: "DELETE" }).catch(() => null);
    setBusy("");
    if (res?.status === 401) return router.push("/");
    if (!res?.ok) return setMessage({ kind: "error", text: "Couldn't reset. Try again." });
    update({ draft: clone(defaults), saved: clone(defaults), errors: {}, tried: false });
    onSaved(null);
    setMessage({ kind: "ok", text: "Reset to the default." });
  };

  // Ctrl/Cmd+S saves the open section.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openJson = () => {
    setJsonText(JSON.stringify(st.draft, null, 2));
    setJsonError("");
    setMode("json");
  };

  const status = useMemo(() => {
    if (!customised) return "Showing the default from the code";
    const t = customised ? new Date(customised) : null;
    return `Customised${t && !Number.isNaN(t.getTime()) ? ` · saved ${t.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}` : ""}`;
  }, [customised]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-xl font-semibold tracking-tight">{section.label}</h2>
          <span className="text-xs text-muted-foreground">{status}</span>
        </div>
        <p className="text-sm text-muted-foreground">{section.help}</p>
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Editor mode" className="inline-flex rounded-md border p-0.5 text-xs">
            {(["form", "json"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                type="button"
                aria-selected={mode === m}
                className={cn("rounded px-2.5 py-1", mode === m ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                onClick={() => (m === "json" ? openJson() : setMode("form"))}
              >
                {m === "form" ? "Form" : "JSON"}
              </button>
            ))}
          </div>
          <a href={section.anchor} target="_blank" rel="noreferrer" className={cn(smallBtn, "h-8 px-3")}>
            View on site ↗
          </a>
          {customised && (
            <button type="button" className={cn(smallBtn, "h-8 px-3")} disabled={busy !== ""} onClick={reset}>
              {busy === "reset" ? "Resetting…" : "Reset to default"}
            </button>
          )}
        </div>
      </header>

      {mode === "form" ? (
        section.kind === "list" ? (
          <Items fields={section.fields} itemLabel={section.itemLabel ?? "item"} titleKeys={section.titleKeys ?? []} value={st.draft} path={[]} errors={st.errors} onChange={change} />
        ) : (
          <Fields fields={section.fields} value={st.draft} path={[]} errors={st.errors} onChange={change} />
        )
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            The whole section as JSON. Changes apply as soon as the JSON is valid; Save checks the content as usual.
          </p>
          <AutoTextarea
            aria-label={`${section.label} as JSON`}
            spellCheck={false}
            className="min-h-64 font-mono text-xs"
            value={jsonText}
            onChange={(e) => {
              setJsonText(e.target.value);
              try {
                const parsed = JSON.parse(e.target.value);
                setJsonError("");
                update({ draft: parsed, errors: st.tried ? validateSection(section, parsed).errors : st.errors });
              } catch (err) {
                setJsonError((err as Error).message);
              }
            }}
          />
          {jsonError && <p className="text-xs text-red-600 dark:text-red-400">JSON: {jsonError}</p>}
          {errorCount > 0 && (
            <ul className="text-xs text-red-600 dark:text-red-400">
              {Object.entries(st.errors).map(([k, v]) => (
                <li key={k}>
                  <span className="font-mono">{k || "(section)"}</span>: {v}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Save bar: sticks to the bottom of the screen while there is something to save. */}
      <div className={cn("sticky bottom-0 z-10 -mx-4 border-t bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-lg sm:border", !dirty && !message && "static border-transparent bg-transparent backdrop-blur-none")}>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={!dirty || busy !== ""}
            className="inline-flex h-9 items-center rounded-md bg-foreground px-4 text-sm font-medium text-background disabled:opacity-40"
          >
            {busy === "save" ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            disabled={!dirty || busy !== ""}
            className={cn(smallBtn, "h-9 px-3 text-sm")}
            onClick={() => {
              update({ draft: clone(st.saved), errors: {}, tried: false });
              setMessage(null);
              if (mode === "json") setJsonText(JSON.stringify(st.saved, null, 2));
            }}
          >
            Discard changes
          </button>
          <span className="text-xs text-muted-foreground">
            {dirty ? "Unsaved changes · Ctrl/⌘ S to save" : "No unsaved changes"}
          </span>
          {message && (
            <span role="status" className={cn("text-xs", message.kind === "error" ? "text-red-600 dark:text-red-400" : "text-green-700 dark:text-green-400")}>
              {message.text}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
