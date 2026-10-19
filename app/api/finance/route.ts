import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { financeEntries } from "@/db/schema";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";

export const dynamic = "force-dynamic";
const types = ["receita", "despesa"] as const;
export async function GET() {
  try { await requireLeaderAccess(); return NextResponse.json(await getDb().select().from(financeEntries).orderBy(desc(financeEntries.entryDate), desc(financeEntries.createdAt))); }
  catch (error) { return leaderErrorResponse(error); }
}
export async function POST(request: Request) {
  try {
    const { user } = await requireLeaderAccess(); const body = await request.json(); const amountCents = Math.round(Number(body.amountCents));
    if (![body.description, body.category, body.entryDate].every((value) => String(value ?? "").trim()) || !Number.isInteger(amountCents) || amountCents <= 0) return NextResponse.json({ error: "Preencha descrição, categoria, valor e data." }, { status: 400 });
    if (!types.includes(body.type)) return NextResponse.json({ error: "Tipo inválido." }, { status: 400 });
    const entry = { id: crypto.randomUUID(), type: body.type as typeof types[number], description: String(body.description).trim(), category: String(body.category).trim(), amountCents, entryDate: String(body.entryDate), createdBy: user.userId, createdAt: Date.now() };
    await getDb().insert(financeEntries).values(entry); return NextResponse.json(entry, { status: 201 });
  } catch (error) { return leaderErrorResponse(error); }
}
