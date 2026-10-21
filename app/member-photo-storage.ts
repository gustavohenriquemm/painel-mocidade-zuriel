import { env } from "cloudflare:workers";

const PHOTO_PREFIX = "member-photos/";
const MAX_PHOTO_BYTES = 1_500_000;
const ALLOWED_PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function bucket() {
  if (!env.BUCKET) {
    throw new Error("O armazenamento de fotos não está disponível.");
  }
  return env.BUCKET;
}

function photoKey(memberId: string) {
  return `${PHOTO_PREFIX}${memberId}`;
}

function decodePhoto(dataUrl: string) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match || !ALLOWED_PHOTO_TYPES.has(match[1])) {
    throw new Error("Formato de foto inválido. Use JPG, PNG ou WebP.");
  }

  const binary = atob(match[2]);
  if (binary.length > MAX_PHOTO_BYTES) {
    throw new Error("A foto ficou muito grande. Escolha outra imagem.");
  }

  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return { bytes, contentType: match[1] };
}

export async function saveMemberPhoto(memberId: string, dataUrl: string) {
  const { bytes, contentType } = decodePhoto(dataUrl);
  await bucket().put(photoKey(memberId), bytes, {
    httpMetadata: { contentType },
    customMetadata: { memberId },
  });
}

export async function getMemberPhoto(memberId: string) {
  return bucket().get(photoKey(memberId));
}

export async function hasMemberPhoto(memberId: string) {
  return Boolean(await bucket().head(photoKey(memberId)));
}

export async function deleteMemberPhoto(memberId: string) {
  await bucket().delete(photoKey(memberId));
}

export async function listMemberPhotoIds() {
  const ids = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await bucket().list({ prefix: PHOTO_PREFIX, cursor });
    for (const object of page.objects) ids.add(object.key.slice(PHOTO_PREFIX.length));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return ids;
}
