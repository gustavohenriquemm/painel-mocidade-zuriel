import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";

const statuses = ["planejado", "em_andamento", "concluido", "pausado"] as const;
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireLeaderAccess(); const { id } = await context.params; const body = await request.json();
    if (![body.title, body.responsible, body.dueDate].every((value) => String(value ?? "").trim())) return NextResponse.json({ error: "Preencha título, responsável e prazo." }, { status: 400 });
    if (!statuses.includes(body.status)) return NextResponse.json({ error: "Status inválido." }, { status: 400 });
    const data = { title: String(body.title).trim(), description: String(body.description ?? "").trim(), responsible: String(body.responsible).trim(), dueDate: String(body.dueDate), progress: Math.max(0, Math.min(100, Number(body.progress) || 0)), status: body.status as typeof statuses[number], updatedAt: Date.now() };
    await getDb().update(projects).set(data).where(eq(projects.id, id)); return NextResponse.json({ id, ...data });
  } catch (error) { return leaderErrorResponse(error); }
}
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try { await requireLeaderAccess(); const { id } = await context.params; await getDb().delete(projects).where(eq(projects.id, id)); return NextResponse.json({ ok: true }); }
  catch (error) { return leaderErrorResponse(error); }
}
