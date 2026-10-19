import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { scheduleEvents } from "@/db/schema";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";

export const dynamic = "force-dynamic";
const categories = ["culto", "ensaio", "reuniao", "evento", "outro"] as const;

export async function GET() {
  try {
    await requireLeaderAccess();
    return NextResponse.json(await getDb().select().from(scheduleEvents).orderBy(asc(scheduleEvents.eventDate), asc(scheduleEvents.eventTime)));
  } catch (error) { return leaderErrorResponse(error); }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireLeaderAccess();
    const body = await request.json();
    if (![body.title, body.eventDate, body.eventTime, body.location].every((value) => String(value ?? "").trim())) return NextResponse.json({ error: "Preencha título, data, horário e local." }, { status: 400 });
    if (!categories.includes(body.category)) return NextResponse.json({ error: "Categoria inválida." }, { status: 400 });
    const event = { id: crypto.randomUUID(), title: String(body.title).trim(), eventDate: String(body.eventDate), eventTime: String(body.eventTime), location: String(body.location).trim(), category: body.category as typeof categories[number], description: String(body.description ?? "").trim(), createdBy: user.userId, createdAt: Date.now() };
    await getDb().insert(scheduleEvents).values(event);
    return NextResponse.json(event, { status: 201 });
  } catch (error) { return leaderErrorResponse(error); }
}
