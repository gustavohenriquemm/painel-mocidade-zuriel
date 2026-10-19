import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { leaderProfiles } from "@/db/schema";
import { leaderErrorResponse, MAX_LEADERS, requireLeaderAccess } from "@/app/leader-access";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireLeaderAccess();
    const leaders = await getDb()
      .select({
        id: leaderProfiles.id,
        displayName: leaderProfiles.displayName,
        email: leaderProfiles.email,
        phone: leaderProfiles.phone,
        ministry: leaderProfiles.ministry,
        bio: leaderProfiles.bio,
        accessRole: leaderProfiles.accessRole,
        active: leaderProfiles.active,
        createdAt: leaderProfiles.createdAt,
      })
      .from(leaderProfiles)
      .orderBy(asc(leaderProfiles.createdAt));
    return NextResponse.json({ leaders, maxLeaders: MAX_LEADERS });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}
