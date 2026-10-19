import { getCurrentAccount } from "./local-auth";

export const MAX_LEADERS = 10;

export class LeaderAccessError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireLeaderAccess() {
  const profile = await getCurrentAccount();
  if (!profile) throw new LeaderAccessError(401, "Faça login para acessar o painel.");
  const user = {
    userId: profile.id,
    username: profile.username,
    displayName: profile.displayName,
    fullName: profile.displayName,
  };
  return { user, profile };
}

export async function requireAdministrator() {
  const access = await requireLeaderAccess();
  if (access.profile.accessRole !== "administrador") {
    throw new LeaderAccessError(403, "Somente o administrador pode gerenciar acessos.");
  }
  return access;
}

export function leaderErrorResponse(error: unknown) {
  if (error instanceof LeaderAccessError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  throw error;
}
