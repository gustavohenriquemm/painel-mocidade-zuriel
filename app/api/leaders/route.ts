import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { leaderAccounts } from "@/db/schema";
import { leaderErrorResponse, MAX_LEADERS, requireAdministrator, requireLeaderAccess } from "@/app/leader-access";
import { ensureDefaultLeaderAccounts, hashPassword, normalizeUsername } from "@/app/local-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireLeaderAccess();
    await ensureDefaultLeaderAccounts();
    const leaders = await getDb()
      .select({
        id: leaderAccounts.id,
        displayName: leaderAccounts.displayName,
        username: leaderAccounts.username,
        phone: leaderAccounts.phone,
        ministry: leaderAccounts.ministry,
        bio: leaderAccounts.bio,
        accessRole: leaderAccounts.accessRole,
        active: leaderAccounts.active,
        createdAt: leaderAccounts.createdAt,
      })
      .from(leaderAccounts)
      .orderBy(asc(leaderAccounts.createdAt));
    return NextResponse.json({ leaders, maxLeaders: MAX_LEADERS });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdministrator();
    const body = await request.json();
    const displayName = String(body.displayName ?? "").trim();
    const username = normalizeUsername(String(body.username ?? ""));
    const password = String(body.password ?? "");
    const accessRole = body.accessRole === "regente" ? "regente" : "lider";
    if (!displayName || username.length < 3) return NextResponse.json({ error: "Informe o nome e um usuário com pelo menos 3 caracteres." }, { status: 400 });
    if (password.length < 8) return NextResponse.json({ error: "A senha precisa ter pelo menos 8 caracteres." }, { status: 400 });
    const db = getDb();
    const current = await db.select({ id: leaderAccounts.id, username: leaderAccounts.username }).from(leaderAccounts);
    if (current.length >= MAX_LEADERS) return NextResponse.json({ error: "O limite de 10 acessos foi atingido." }, { status: 400 });
    if (current.some((item) => item.username === username)) return NextResponse.json({ error: "Este nome de usuário já está em uso." }, { status: 409 });
    const passwordData = await hashPassword(password);
    const now = Date.now();
    const leader = {
      id: crypto.randomUUID(), username, displayName, phone: "", ministry: accessRole === "regente" ? "Regência" : "Liderança", bio: "",
      accessRole, active: true, createdAt: now, updatedAt: now,
      passwordHash: passwordData.hash, passwordSalt: passwordData.salt,
    };
    await db.insert(leaderAccounts).values(leader);
    const { passwordHash: _hash, passwordSalt: _salt, updatedAt: _updatedAt, ...safeLeader } = leader;
    return NextResponse.json(safeLeader, { status: 201 });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}
