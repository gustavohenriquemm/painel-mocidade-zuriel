import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { leaderProfiles } from "@/db/schema";
import { getChatGPTUser } from "./chatgpt-auth";

export const MAX_LEADERS = 10;

export class LeaderAccessError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireLeaderAccess() {
  const user = await getChatGPTUser();
  if (!user) throw new LeaderAccessError(401, "Faça login para acessar o painel.");

  const db = getDb();
  const [existing] = await db
    .select()
    .from(leaderProfiles)
    .where(eq(leaderProfiles.userId, user.userId))
    .limit(1);

  if (existing) {
    if (!existing.active) throw new LeaderAccessError(403, "Este acesso de líder está desativado.");
    return { user, profile: existing };
  }

  const currentLeaders = await db
    .select()
    .from(leaderProfiles)
    .orderBy(asc(leaderProfiles.createdAt));

  if (currentLeaders.length >= MAX_LEADERS) {
    throw new LeaderAccessError(403, "O limite de 10 líderes já foi preenchido.");
  }

  const now = Date.now();
  const profile = {
    id: crypto.randomUUID(),
    userId: user.userId,
    email: user.email.toLowerCase(),
    displayName: user.fullName ?? user.displayName,
    phone: "",
    ministry: currentLeaders.length === 0 ? "Administrador geral" : "Liderança",
    bio: "",
    accessRole: (currentLeaders.length === 0 ? "administrador" : "lider") as "administrador" | "lider",
    active: true,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(leaderProfiles).values(profile);
  return { user, profile };
}

export function leaderErrorResponse(error: unknown) {
  if (error instanceof LeaderAccessError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  throw error;
}
