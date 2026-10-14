import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { members } from "@/db/schema";
import { getChatGPTUser } from "@/app/chatgpt-auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getChatGPTUser();
  if (!user) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();

  if (!["batizado", "nao_batizado", "preparacao"].includes(String(body.baptismStatus))) {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 });
  }

  const data = {
    fullName: String(body.fullName).trim(),
    birthDate: String(body.birthDate),
    phone: String(body.phone).trim(),
    neighborhood: String(body.neighborhood).trim(),
    role: String(body.role).trim(),
    baptismStatus: body.baptismStatus as "batizado" | "nao_batizado" | "preparacao",
    notes: String(body.notes ?? "").trim(),
  };

  await getDb()
    .update(members)
    .set(data)
    .where(and(eq(members.id, id), eq(members.ownerId, user.userId)));
  return NextResponse.json({ id, ...data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getChatGPTUser();
  if (!user) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const { id } = await context.params;

  await getDb()
    .delete(members)
    .where(and(eq(members.id, id), eq(members.ownerId, user.userId)));
  return NextResponse.json({ ok: true });
}
