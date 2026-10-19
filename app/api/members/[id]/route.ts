import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { members } from "@/db/schema";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
  await requireLeaderAccess();
  const { id } = await context.params;
  const body = await request.json();

  if (!["batizado", "nao_batizado", "preparacao", "sem_registro"].includes(String(body.baptismStatus))) {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 });
  }

  const data = {
    fullName: String(body.fullName).trim(),
    birthDate: String(body.birthDate),
    phone: String(body.phone).trim(),
    neighborhood: String(body.neighborhood).trim(),
    role: String(body.role).trim(),
    baptismStatus: body.baptismStatus as "batizado" | "nao_batizado" | "preparacao" | "sem_registro",
    notes: String(body.notes ?? "").trim(),
  };

  await getDb()
    .update(members)
    .set(data)
    .where(eq(members.id, id));
  return NextResponse.json({ id, ...data });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
  await requireLeaderAccess();
  const { id } = await context.params;

  await getDb()
    .delete(members)
    .where(eq(members.id, id));
  return NextResponse.json({ ok: true });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}
