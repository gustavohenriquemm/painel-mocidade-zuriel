import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { members } from "@/db/schema";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";

export const dynamic = "force-dynamic";

type SeedMember = readonly [
  name: string,
  birthDate: string,
  baptismStatus: "batizado" | "nao_batizado" | "preparacao" | "sem_registro",
  notes: string,
  role?: string,
];

const seedMembers: readonly SeedMember[] = [
  ["Adriana", "1900-11-06", "batizado", ""],
  ["Adrieli", "1900-02-14", "sem_registro", "Batismo, não tenho registro."],
  ["Beatriz Dantas", "1900-12-09", "batizado", ""],
  ["Beatriz Elienay", "1900-02-10", "batizado", ""],
  ["Carlos (Cadu)", "1900-08-24", "batizado", ""],
  ["Dalva", "1900-06-26", "batizado", ""],
  ["Edna", "1900-12-12", "batizado", ""],
  ["Eric", "1900-08-27", "batizado", ""],
  ["Estela", "1900-04-11", "nao_batizado", ""],
  ["Franciel", "1900-01-23", "batizado", ""],
  ["Franciele", "1900-05-14", "batizado", ""],
  ["Gisele", "1900-03-21", "batizado", ""],
  ["Ingrid", "1900-07-15", "batizado", ""],
  ["Isabela", "1900-09-10", "batizado", "Batismo, não tenho registro."],
  ["Jefferson Costa", "1900-11-10", "batizado", ""],
  ["Jefferson Arcanjo", "1900-03-15", "batizado", "Batismo, não tenho registro."],
  ["Kayque", "1900-03-20", "batizado", ""],
  ["Lucas Queiroz", "1900-03-17", "batizado", "Batismo, não tenho registro."],
  ["Matheus", "1900-09-06", "batizado", ""],
  ["Mayara", "1900-06-07", "batizado", ""],
  ["Michele", "1900-07-29", "batizado", ""],
  ["Patrícia", "1900-02-05", "batizado", ""],
  ["Rafael", "1900-06-24", "batizado", ""],
  ["Rebeca", "1900-09-01", "batizado", ""],
  ["Renata Matheus", "1900-03-18", "batizado", ""],
  ["Renata Nogueira", "1900-07-12", "batizado", ""],
  ["Thais", "1900-07-25", "batizado", "Batismo, não tenho registro."],
  ["Thais Monique", "1900-11-09", "sem_registro", "Batismo, não tenho registro."],
  ["Yasmin (Didi)", "1900-05-17", "batizado", ""],
  ["Gustavo Henrique", "1900-01-01", "sem_registro", "Data de nascimento, telefone, bairro e situação de batismo pendentes."],
  ["Victor", "1900-01-01", "sem_registro", "Data de nascimento, telefone, bairro e situação de batismo pendentes.", "Líder"],
  ["Douglas", "1900-01-01", "sem_registro", "Novo membro. Data de nascimento, telefone, bairro e situação de batismo pendentes."],
  ["Ygor", "1900-01-01", "sem_registro", "Data de nascimento, telefone, bairro e situação de batismo pendentes."],
  ["Yasmin Gabrielly", "1900-01-01", "sem_registro", "Data de nascimento, telefone, bairro e situação de batismo pendentes.", "Regente"],
];

export async function GET() {
  try {
  const { user } = await requireLeaderAccess();

  const db = getDb();
  let data = await db
    .select()
    .from(members)
    .orderBy(desc(members.createdAt));

  if (data.length === 0) {
    const seedRows = seedMembers.map((item, index) => ({
        id: crypto.randomUUID(),
        ownerId: user.userId,
        fullName: item[0],
        birthDate: item[1],
        phone: "Não informado",
        neighborhood: "Não informado",
        role: item[4] ?? "Membro",
        baptismStatus: item[2],
        notes: item[1] === "1900-01-01"
          ? item[3]
          : [item[3], "Ano de nascimento, telefone, bairro e função não informados no documento."].filter(Boolean).join(" "),
        createdAt: index + 1,
      }));
    await db.batch([
      db.insert(members).values(seedRows.slice(0, 9)),
      db.insert(members).values(seedRows.slice(9)),
    ]);
    data = await db
      .select()
      .from(members)
      .orderBy(desc(members.createdAt));
  }

  return NextResponse.json(data);
  } catch (error) {
    return leaderErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
  const { user } = await requireLeaderAccess();

  const body = await request.json();
  const error = validate(body);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const member = {
    id: crypto.randomUUID(),
    ownerId: user.userId,
    fullName: String(body.fullName).trim(),
    birthDate: String(body.birthDate),
    phone: String(body.phone).trim(),
    neighborhood: String(body.neighborhood).trim(),
    role: String(body.role).trim(),
    baptismStatus: body.baptismStatus as "batizado" | "nao_batizado" | "preparacao" | "sem_registro",
    notes: String(body.notes ?? "").trim(),
    createdAt: Date.now(),
  };

  await getDb().insert(members).values(member);
  return NextResponse.json(member, { status: 201 });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}

function validate(body: Record<string, unknown>) {
  if (!body.fullName || !body.birthDate || !body.phone || !body.neighborhood || !body.role) {
    return "Preencha todos os campos obrigatórios.";
  }
  if (!["batizado", "nao_batizado", "preparacao", "sem_registro"].includes(String(body.baptismStatus))) {
    return "Status de batismo inválido.";
  }
  return null;
}
