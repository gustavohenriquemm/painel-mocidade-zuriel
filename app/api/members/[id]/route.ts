import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { members } from "@/db/schema";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";
import { deleteMemberPhoto, hasMemberPhoto, saveMemberPhoto } from "@/app/member-photo-storage";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
  await requireLeaderAccess();
  const { id } = await context.params;
  const body = await request.json();

  if (!["batizado", "nao_batizado"].includes(String(body.baptismStatus))) {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 });
  }

  const data = {
    fullName: String(body.fullName).trim(),
    birthDate: String(body.birthDate),
    phone: String(body.phone).trim(),
    neighborhood: String(body.neighborhood).trim(),
    role: String(body.role).trim(),
    baptismStatus: body.baptismStatus as "batizado" | "nao_batizado",
    notes: String(body.notes ?? "").trim(),
  };

  const photoDataUrl = typeof body.photoDataUrl === "string" ? body.photoDataUrl : "";
  if (photoDataUrl) {
    try {
      await saveMemberPhoto(id, photoDataUrl);
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível salvar a foto." }, { status: 400 });
    }
  }

  await getDb()
    .update(members)
    .set(data)
    .where(eq(members.id, id));
  return NextResponse.json({ id, ...data, hasPhoto: photoDataUrl ? true : await hasMemberPhoto(id) });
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
  await deleteMemberPhoto(id).catch(() => undefined);
  return NextResponse.json({ ok: true });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}
