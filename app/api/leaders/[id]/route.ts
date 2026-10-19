import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { leaderAccounts } from "@/db/schema";
import { leaderErrorResponse, requireAdministrator } from "@/app/leader-access";
import { hashPassword } from "@/app/local-auth";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireAdministrator();
    const { id } = await context.params;
    if (id === profile.id) return NextResponse.json({ error: "O administrador não pode desativar o próprio acesso." }, { status: 400 });
    const body = await request.json();
    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (typeof body.active === "boolean") updates.active = body.active;
    if (["lider", "regente"].includes(String(body.accessRole))) updates.accessRole = body.accessRole;
    const password = String(body.password ?? "");
    if (password) {
      if (password.length < 8) return NextResponse.json({ error: "A senha precisa ter pelo menos 8 caracteres." }, { status: 400 });
      const passwordData = await hashPassword(password);
      updates.passwordHash = passwordData.hash;
      updates.passwordSalt = passwordData.salt;
    }
    await getDb().update(leaderAccounts).set(updates).where(eq(leaderAccounts.id, id));
    return NextResponse.json({ id, ...updates });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireAdministrator();
    const { id } = await context.params;
    if (id === profile.id) return NextResponse.json({ error: "O administrador não pode excluir o próprio acesso." }, { status: 400 });
    await getDb().delete(leaderAccounts).where(eq(leaderAccounts.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}
