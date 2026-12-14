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

type DefaultLeaderSeed = {
  id: string;
  username: string;
  displayName: string;
  ministry: string;
  accessRole: "administrador" | "lider" | "regente";
  password: string;
};

const DEFAULT_LEADER_ACCOUNTS: DefaultLeaderSeed[] = [
  {
    id: "admin-zuriel",
    username: "admin",
    displayName: "Administrador Zuriel",
    ministry: "Liderança",
    accessRole: "administrador",
    password: process.env.ZURIEL_ADMIN_PASSWORD ?? "Zuriel@2026",
  },
  {
    id: "leader-victor",
    username: "victor",
    displayName: "Victor",
    ministry: "Liderança",
    accessRole: "administrador",
    password: process.env.ZURIEL_LEADER_PASSWORD ?? "Zuriel@2026",
  },
  {
    id: "leader-matheus",
    username: "matheus",
    displayName: "Matheus",
    ministry: "Liderança",
    accessRole: "lider",
    password: process.env.ZURIEL_LEADER_PASSWORD ?? "Zuriel@2026",
  },
  {
    id: "leader-yasmin",
    username: "yasmin",
    displayName: "Yasmin Gabrielly",
    ministry: "Regência",
    accessRole: "regente",
    password: process.env.ZURIEL_LEADER_PASSWORD ?? "Zuriel@2026",
  },
  {
    id: "leader-renata",
    username: "renata",
    displayName: "Renata Matheus",
    ministry: "Regência",
    accessRole: "regente",
    password: process.env.ZURIEL_LEADER_PASSWORD ?? "Zuriel@2026",
  },
  {
    id: "unifecaf-review-admin",
    username: "unifecaf",
    displayName: "Avaliação UniFECAF",
    ministry: "Avaliação Acadêmica",
    accessRole: "administrador",
    password: process.env.ZURIEL_UNIFECAF_PASSWORD ?? "Unifecaf@2026",
  },
];

export async function ensureDefaultLeaderAccounts() {
  await ensureDbReady();
  const db = getDb();
  const existing = await db.select({ id: leaderAccounts.id }).from(leaderAccounts);
  const existingIds = new Set(existing.map((row) => row.id));
  const now = Date.now();
  for (const seed of DEFAULT_LEADER_ACCOUNTS) {
    if (existingIds.has(seed.id)) continue;
    const passwordData = await hashPassword(seed.password);
    await db
      .insert(leaderAccounts)
      .values({
        id: seed.id,
        username: seed.username,
        displayName: seed.displayName,
        phone: "",
        ministry: seed.ministry,
        bio: "",
        accessRole: seed.accessRole,
        active: true,
        createdAt: now,
        updatedAt: now,
        passwordHash: passwordData.hash,
        passwordSalt: passwordData.salt,
      })
      .onConflictDoNothing();
  }
}

export async function verifyCredentials(username: string, password: string) {
  await ensureDefaultLeaderAccounts();
  const normalized = normalizeUsername(username);
  const [account] = await getDb().select().from(leaderAccounts).where(eq(leaderAccounts.username, normalized)).limit(1);
  if (!account?.active || !await verifyPassword(password, account.passwordSalt, account.passwordHash)) return null;
  return account;
}

export async function createSession(accountId: string) {
  const payload: SessionPayload = { accountId, expiresAt: Date.now() + 12 * 60 * 60 * 1000 };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  return `${encodedPayload}.${toBase64Url(await hmac(encodedPayload))}`;
}

export async function getCurrentAccount() {
  await ensureDefaultLeaderAccounts();
  const token = (await cookies()).get(LEADER_COOKIE)?.value;
  if (!token) return null;
  const [encodedPayload, encodedSignature, extra] = token.split(".");
  if (!encodedPayload || !encodedSignature || extra) return null;
  try {
    if (!safeEqual(fromBase64Url(encodedSignature), await hmac(encodedPayload))) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(encodedPayload))) as SessionPayload;
    if (payload.expiresAt <= Date.now()) return null;
    const [account] = await getDb().select().from(leaderAccounts).where(eq(leaderAccounts.id, payload.accountId)).limit(1);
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
