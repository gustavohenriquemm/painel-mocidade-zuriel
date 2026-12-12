import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { ensureDbReady, getDb } from "@/db";
import { leaderAccounts } from "@/db/schema";

export const LEADER_COOKIE = "zuriel_panel_session";
const encoder = new TextEncoder();

type SessionPayload = { accountId: string; expiresAt: number };

function sessionSecret() {
  return String(process.env.PANEL_SESSION_SECRET ?? "zuriel-panel-vercel-secret-2026");
}

function toBase64Url(value: Uint8Array | string) {
  const bytes = typeof value === "string" ? encoder.encode(value) : value;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  return new Uint8Array(Array.from(binary, (character) => character.charCodeAt(0)));
}

function fromHex(value: string) {
  if (!/^[0-9a-f]+$/i.test(value) || value.length % 2) return new Uint8Array();
  return new Uint8Array(value.match(/.{2}/g)?.map((byte) => Number.parseInt(byte, 16)) ?? []);
}

function toHex(value: ArrayBuffer | Uint8Array) {
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function safeEqual(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
  return difference === 0;
}

async function hmac(value: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(sessionSecret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ".");
}

export async function hashPassword(password: string, saltHex?: string) {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const hash = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, material, 256);
  return { salt: toHex(salt), hash: toHex(hash) };
}

export async function verifyPassword(password: string, saltHex: string, expectedHash: string) {
  const result = await hashPassword(password, saltHex);
  return safeEqual(fromHex(result.hash), fromHex(expectedHash));
}

const UNIFECAF_ACCOUNT_ID = "unifecaf-review-admin";

async function ensureUnifecafAccount() {
  const passwordData = await hashPassword("Unifecaf@2026");
  const now = Date.now();
  await getDb()
    .insert(leaderAccounts)
    .values({
      id: UNIFECAF_ACCOUNT_ID,
      username: "unifecaf",
      displayName: "Avaliação UniFECAF",
      phone: "",
      ministry: "Avaliação Acadêmica",
      bio: "",
      accessRole: "administrador",
      active: true,
      createdAt: now,
      updatedAt: now,
      passwordHash: passwordData.hash,
      passwordSalt: passwordData.salt,
    })
    .onConflictDoNothing();
  const [account] = await getDb().select().from(leaderAccounts).where(eq(leaderAccounts.id, UNIFECAF_ACCOUNT_ID)).limit(1);
  return account ?? null;
}

export async function verifyCredentials(username: string, password: string) {
  await ensureDbReady();
  const normalized = normalizeUsername(username);
  let [account] = await getDb().select().from(leaderAccounts).where(eq(leaderAccounts.username, normalized)).limit(1);
  if (!account && normalized === "unifecaf" && password === "Unifecaf@2026") {
    account = (await ensureUnifecafAccount()) ?? undefined;
  }
  if (!account?.active || !await verifyPassword(password, account.passwordSalt, account.passwordHash)) return null;
  return account;
}

export async function createSession(accountId: string) {
  const payload: SessionPayload = { accountId, expiresAt: Date.now() + 12 * 60 * 60 * 1000 };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  return `${encodedPayload}.${toBase64Url(await hmac(encodedPayload))}`;
}

export async function getCurrentAccount() {
  await ensureDbReady();
  const token = (await cookies()).get(LEADER_COOKIE)?.value;
  if (!token) return null;
  const [encodedPayload, encodedSignature, extra] = token.split(".");
  if (!encodedPayload || !encodedSignature || extra) return null;
  try {
    if (!safeEqual(fromBase64Url(encodedSignature), await hmac(encodedPayload))) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(encodedPayload))) as SessionPayload;
    if (payload.expiresAt <= Date.now()) return null;
    let [account] = await getDb().select().from(leaderAccounts).where(eq(leaderAccounts.id, payload.accountId)).limit(1);
    if (!account && payload.accountId === UNIFECAF_ACCOUNT_ID) {
      account = (await ensureUnifecafAccount()) ?? undefined;
    }
    return account?.active ? account : null;
  } catch {
    return null;
  }
}

export const leaderCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 12 * 60 * 60,
};
