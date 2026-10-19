import { NextResponse } from "next/server";
import { createSession, leaderCookieOptions, LEADER_COOKIE, verifyCredentials } from "@/app/local-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const account = await verifyCredentials(String(body.username ?? ""), String(body.password ?? ""));
  if (!account) return NextResponse.json({ error: "Usuário ou senha inválidos." }, { status: 401 });
  const response = NextResponse.json({ ok: true, role: account.accessRole });
  response.cookies.set(LEADER_COOKIE, await createSession(account.id), leaderCookieOptions);
  return response;
}
