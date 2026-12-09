import { env } from "cloudflare:workers";

const encoder = new TextEncoder();
const cookie = "__Secure-zuriel_academic";
const cutoff = Date.parse("2028-01-01T03:00:00Z");
const sessionLength = 8 * 60 * 60;

export const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function configuredCode() {
  return env.ZURIEL_UNIFECAF_REVIEW_CODE ?? "";
}

export function unavailableStatus(now = Date.now()) {
  if (now >= cutoff) return 410;
  return configuredCode().length >= 24 ? null : 503;
}

async function hmacKey(code: string) {
  return crypto.subtle.importKey("raw", encoder.encode(code), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function hex(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, "0")).join("");
}

export async function acceptsCode(code: string) {
  const expected = configuredCode();
  if (unavailableStatus() || code.length > 128) return false;
  const tag = await crypto.subtle.sign("HMAC", await hmacKey(expected), encoder.encode("zuriel-review-login"));
  return crypto.subtle.verify("HMAC", await hmacKey(code), tag, encoder.encode("zuriel-review-login"));
}

export async function makeSession(now = Date.now()) {
  const expires = Math.floor(Math.min(cutoff, now + sessionLength * 1000) / 1000);
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(configuredCode()), encoder.encode(`zuriel-review:${expires}`));
  const maxAge = expires - Math.floor(now / 1000);
  return `${cookie}=${expires}.${hex(signature)}; Path=/avaliacao; Max-Age=${maxAge}; Secure; HttpOnly; SameSite=Lax`;
}

export async function hasSession(request: Request, now = Date.now()) {
  if (unavailableStatus(now)) return false;
  const value = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookie}=`));
  const match = value?.slice(cookie.length + 1).match(/^(\d{10})\.([0-9a-f]{64})$/);
  if (!match) return false;
  const [, expires, signature] = match;
  const deadline = Number(expires) * 1000;
  if (deadline <= now || deadline > cutoff) return false;
  const bytes = Uint8Array.from(signature.match(/.{2}/g) ?? [], (part) => Number.parseInt(part, 16));
  return crypto.subtle.verify("HMAC", await hmacKey(configuredCode()), bytes, encoder.encode(`zuriel-review:${expires}`));
}
