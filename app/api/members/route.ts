import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { members } from "@/db/schema";
import { getChatGPTUser } from "@/app/chatgpt-auth";

export const dynamic = "force-dynamic";

const seedMembers = [
  ["Ana Clara Silva", "2007-03-14", "(11) 98765-4321", "Centro", "Membro", "batizado", "Ama louvor e toca teclado."],
  ["Bruno Santos", "2005-08-22", "(11) 91234-5678", "Jardim Paulista", "Ministério de Louvor", "batizado", "Toca violão."],
  ["Camila Oliveira", "2009-11-03", "(11) 99876-5432", "Vila Nova", "Membro", "preparacao", "Participa ativamente."],
  ["Daniel Ferreira", "2002-06-17", "(11) 97654-3210", "Centro", "Departamento de Mídia", "batizado", "Ajuda nas transmissões."],
  ["Esther Lima", "2006-12-09", "(11) 93456-7890", "Jardim das Flores", "Membro", "preparacao", "Muito dedicada."],
  ["Gabriel Rocha", "2004-04-25", "(11) 98888-1122", "Parque do Sol", "Liderança de Jovens", "batizado", "Líder de célula."],
  ["Isabella Mendes", "2008-01-30", "(11) 93333-4455", "Vila Esperança", "Membro", "nao_batizado", "Interessada em servir."],
  ["João Pedro Alves", "2005-09-12", "(11) 97777-6655", "Centro", "Ministério de Louvor", "batizado", "Toca bateria."],
  ["Larissa Souza", "2003-10-28", "(11) 98877-2211", "Jardim América", "Intercessão", "batizado", "Apoia os encontros."],
  ["Matheus Ribeiro", "2007-02-05", "(11) 95544-8899", "Vila Nova", "Membro", "nao_batizado", "Novo na mocidade."],
  ["Nicole Martins", "2010-05-19", "(11) 94455-6677", "Centro", "Coreografia", "preparacao", "Participa das apresentações."],
  ["Pedro Henrique", "2001-07-07", "(11) 96677-3344", "Parque do Sol", "Sonoplastia", "batizado", "Opera a mesa de som."],
  ["Rafaela Costa", "2006-10-21", "(11) 92233-7744", "Jardim Paulista", "Recepção", "batizado", "Recepciona visitantes."],
  ["Samuel Nunes", "2008-10-16", "(11) 97712-8855", "Vila Esperança", "Membro", "nao_batizado", "Participa dos estudos."],
  ["Vitória Gomes", "2004-12-18", "(11) 98721-4567", "Jardim das Flores", "Ministério de Louvor", "batizado", "Vocalista."],
  ["Yasmin Cardoso", "2009-03-02", "(11) 95432-1098", "Centro", "Membro", "preparacao", "Em classe de batismo."],
  ["André Luiz", "2000-10-24", "(11) 92345-6780", "Jardim América", "Diaconia", "batizado", "Auxilia na organização."],
  ["Beatriz Melo", "2007-10-30", "(11) 96543-2109", "Vila Nova", "Mídia Social", "nao_batizado", "Cria conteúdo para as redes."],
] as const;

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const db = getDb();
  let data = await db
    .select()
    .from(members)
    .where(eq(members.ownerId, user.userId))
    .orderBy(desc(members.createdAt));

  if (data.length === 0) {
    const now = Date.now();
    const seedRows = seedMembers.map((item, index) => ({
        id: crypto.randomUUID(),
        ownerId: user.userId,
        fullName: item[0],
        birthDate: item[1],
        phone: item[2],
        neighborhood: item[3],
        role: item[4],
        baptismStatus: item[5],
        notes: item[6],
        createdAt: now - index * 86400000 * 4,
      }));
    await db.batch([
      db.insert(members).values(seedRows.slice(0, 9)),
      db.insert(members).values(seedRows.slice(9)),
    ]);
    data = await db
      .select()
      .from(members)
      .where(eq(members.ownerId, user.userId))
      .orderBy(desc(members.createdAt));
  }

  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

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
    baptismStatus: body.baptismStatus as "batizado" | "nao_batizado" | "preparacao",
    notes: String(body.notes ?? "").trim(),
    createdAt: Date.now(),
  };

  await getDb().insert(members).values(member);
  return NextResponse.json(member, { status: 201 });
}

function validate(body: Record<string, unknown>) {
  if (!body.fullName || !body.birthDate || !body.phone || !body.neighborhood || !body.role) {
    return "Preencha todos os campos obrigatórios.";
  }
  if (!["batizado", "nao_batizado", "preparacao"].includes(String(body.baptismStatus))) {
    return "Status de batismo inválido.";
  }
  return null;
}
