import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { scheduleEvents } from "@/db/schema";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";

const categories = ["culto", "ensaio", "reuniao", "evento", "outro"] as const;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireLeaderAccess(); const { id } = await context.params; const body = await request.json();
    if (![body.title, body.eventDate, body.eventTime, body.location].every((value) => String(value ?? "").trim())) return NextResponse.json({ error: "Preencha título, data, horário e local." }, { status: 400 });
    if (!categories.includes(body.category)) return NextResponse.json({ error: "Categoria inválida." }, { status: 400 });
    const data = { title: String(body.title).trim(), eventDate: String(body.eventDate), eventTime: String(body.eventTime), location: String(body.location).trim(), category: body.category as typeof categories[number], description: String(body.description ?? "").trim() };
    await getDb().update(scheduleEvents).set(data).where(eq(scheduleEvents.id, id)); return NextResponse.json({ id, ...data });
  } catch (error) { return leaderErrorResponse(error); }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try { await requireLeaderAccess(); const { id } = await context.params; await getDb().delete(scheduleEvents).where(eq(scheduleEvents.id, id)); return NextResponse.json({ ok: true }); }
  catch (error) { return leaderErrorResponse(error); }
}
