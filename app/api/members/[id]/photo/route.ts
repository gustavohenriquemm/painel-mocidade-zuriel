import { getMemberPhoto } from "@/app/member-photo-storage";
import { leaderErrorResponse, requireLeaderAccess } from "@/app/leader-access";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireLeaderAccess();
    const { id } = await context.params;
    const object = await getMemberPhoto(id);
    if (!object) return new Response("Foto não encontrada", { status: 404 });

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("Cache-Control", "private, max-age=300");
    headers.set("ETag", object.httpEtag);
    return new Response(object.body, { headers });
  } catch (error) {
    return leaderErrorResponse(error);
  }
}
