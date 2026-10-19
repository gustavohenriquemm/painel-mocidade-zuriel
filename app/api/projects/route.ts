import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";

export const dynamic = "force-dynamic";
const statuses = ["planejado", "em_andamento", "concluido", "pausado"] as const;

export async function GET() {
  try { await requireLeaderAccess(); return NextResponse.json(await getDb().select().from(projects).orderBy(desc(projects.createdAt))); }
  catch (error) { return leaderErrorResponse(error); }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireLeaderAccess(); const body = await request.json();
    if (![body.title, body.responsible, body.dueDate].every((value) => String(value ?? "").trim())) return NextResponse.json({ error: "Preencha título, responsável e prazo." }, { status: 400 });
    if (!statuses.includes(body.status)) return NextResponse.json({ error: "Status inválido." }, { status: 400 });
    const progress = Math.max(0, Math.min(100, Number(body.progress) || 0)); const now = Date.now();
    const project = { id: crypto.randomUUID(), title: String(body.title).trim(), description: String(body.description ?? "").trim(), responsible: String(body.responsible).trim(), dueDate: String(body.dueDate), progress, status: body.status as typeof statuses[number], createdBy: user.userId, createdAt: now, updatedAt: now };
    await getDb().insert(projects).values(project); return NextResponse.json(project, { status: 201 });
  } catch (error) { return leaderErrorResponse(error); }
}
