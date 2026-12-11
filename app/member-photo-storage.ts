import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const PHOTO_DIR = process.env.PHOTO_DIR ?? "/tmp/zuriel-member-photos";
const MAX_PHOTO_BYTES = 1_500_000;
const ALLOWED_PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function ensurePhotoDir() {
  await mkdir(PHOTO_DIR, { recursive: true });
}

function safeId(memberId: string) {
  return memberId.replace(/[^a-zA-Z0-9_-]/g, "_");
}

function photoPath(memberId: string) {
  return path.join(/*turbopackIgnore: true*/ PHOTO_DIR, safeId(memberId));
}

function decodePhoto(dataUrl: string) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match || !ALLOWED_PHOTO_TYPES.has(match[1])) {
    throw new Error("Formato de foto inválido. Use JPG, PNG ou WebP.");
  }

  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > MAX_PHOTO_BYTES) {
    throw new Error("A foto ficou muito grande. Escolha outra imagem.");
  }

  return { bytes, contentType: match[1] };
}

export async function saveMemberPhoto(memberId: string, dataUrl: string) {
  const { bytes, contentType } = decodePhoto(dataUrl);
  await ensurePhotoDir();
  const base = photoPath(memberId);
  await writeFile(base, bytes);
  await writeFile(`${base}.meta.json`, JSON.stringify({ contentType }));
}

export async function getMemberPhoto(memberId: string) {
  const base = photoPath(memberId);
  try {
    const body = await readFile(/*turbopackIgnore: true*/ base);
    let contentType = "image/jpeg";
    try {
      const meta = JSON.parse(await readFile(/*turbopackIgnore: true*/ `${base}.meta.json`, "utf8")) as { contentType?: string };
      if (meta.contentType) contentType = meta.contentType;
    } catch {
      // ignore missing metadata
    }
    const httpEtag = `"${createHash("sha1").update(body).digest("hex")}"`;
    return {
      body: new Uint8Array(body),
      httpEtag,
      writeHttpMetadata(headers: Headers) {
        headers.set("Content-Type", contentType);
      },
    };
  } catch {
    return null;
  }
}

export async function hasMemberPhoto(memberId: string) {
  try {
    await stat(/*turbopackIgnore: true*/ photoPath(memberId));
    return true;
  } catch {
    return false;
  }
}

export async function deleteMemberPhoto(memberId: string) {
  const base = photoPath(memberId);
  await unlink(base).catch(() => {});
  await unlink(`${base}.meta.json`).catch(() => {});
}

export async function listMemberPhotoIds() {
  try {
    const entries = await readdir(/*turbopackIgnore: true*/ PHOTO_DIR);
    return new Set(entries.filter((name) => !name.endsWith(".meta.json")));
  } catch {
    return new Set<string>();
  }
}
