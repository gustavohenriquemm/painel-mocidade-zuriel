import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { leaderProfiles } from "@/db/schema";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { profile } = await requireLeaderAccess();
    return NextResponse.json(profile);
  } catch (error) {
    return leaderErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { profile } = await requireLeaderAccess();
    const body = await request.json();
    const displayName = String(body.displayName ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const ministry = String(body.ministry ?? "").trim();
    const bio = String(body.bio ?? "").trim();

    if (!displayName || !ministry) {
      return NextResponse.json({ error: "Informe seu nome e sua função na liderança." }, { status: 400 });
    }

    const updates = { displayName, phone, ministry, bio, updatedAt: Date.now() };
    await getDb().update(leaderProfiles).set(updates).where(eq(leaderProfiles.id, profile.id));
    return NextResponse.json({ ...profile, ...updates });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}
