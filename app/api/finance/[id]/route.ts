import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { financeEntries } from "@/db/schema";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";

const types = ["receita", "despesa"] as const;
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireLeaderAccess(); const { id } = await context.params; const body = await request.json(); const amountCents = Math.round(Number(body.amountCents));
    if (![body.description, body.category, body.entryDate].every((value) => String(value ?? "").trim()) || !Number.isInteger(amountCents) || amountCents <= 0) return NextResponse.json({ error: "Preencha descrição, categoria, valor e data." }, { status: 400 });
    if (!types.includes(body.type)) return NextResponse.json({ error: "Tipo inválido." }, { status: 400 });
    const data = { type: body.type as typeof types[number], description: String(body.description).trim(), category: String(body.category).trim(), amountCents, entryDate: String(body.entryDate) };
    await getDb().update(financeEntries).set(data).where(eq(financeEntries.id, id)); return NextResponse.json({ id, ...data });
  } catch (error) { return leaderErrorResponse(error); }
}
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try { await requireLeaderAccess(); const { id } = await context.params; await getDb().delete(financeEntries).where(eq(financeEntries.id, id)); return NextResponse.json({ ok: true }); }
  catch (error) { return leaderErrorResponse(error); }
}
