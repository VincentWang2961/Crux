// Uploaded images for the content editor (photos, the portrait, project photos). Server-only.
// Files live in <data dir>/media/ (the crux-data volume) and are served by app/media/[name].
// Only JPEG, PNG and WebP are accepted; their pixel size is read from the file header, so the
// editor can fill in width / height (the pages use them for the aspect ratio).

import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { dataDir } from "@/lib/content";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const mediaDir = () => path.join(dataDir(), "media");

export const MEDIA_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/** Pixel size and kind from the first bytes of a JPEG, PNG or WebP; null for anything else. */
export function imageInfo(b: Buffer): { ext: "jpg" | "png" | "webp"; width: number; height: number } | null {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) {
    return { ext: "png", width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  }
  if (b.length > 30 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const chunk = b.toString("ascii", 12, 16);
    if (chunk === "VP8 ") return { ext: "webp", width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (chunk === "VP8L") {
      const bits = b.readUInt32LE(21);
      return { ext: "webp", width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (chunk === "VP8X") return { ext: "webp", width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
    return null;
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    // Walk the JPEG segments to the first start-of-frame marker.
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = b[i + 1];
      const len = b.readUInt16BE(i + 2);
      const sof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (sof) return { ext: "jpg", height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      i += 2 + len;
    }
  }
  return null;
}

/** "My Photo (1).JPG" → "my-photo-1-3fa2.jpg": safe, readable and unique. */
export function mediaName(original: string, ext: string) {
  const base =
    original
      .replace(/\.[^.]*$/, "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "image";
  return `${base}-${randomBytes(2).toString("hex")}.${ext}`;
}

export const SAFE_NAME = /^[a-z0-9][a-z0-9-]*\.(jpg|png|webp)$/;

export async function saveMedia(name: string, bytes: Buffer) {
  await fs.mkdir(mediaDir(), { recursive: true });
  await fs.writeFile(path.join(mediaDir(), name), bytes);
}
