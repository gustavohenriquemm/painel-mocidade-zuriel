import dashboard from "./painel.html?raw";
import { hasSession, privateHeaders } from "../access";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await hasSession(request))) {
    return new Response(null, { status: 303, headers: { ...privateHeaders, Location: "/avaliacao" } });
  }
  return new Response(dashboard, {
    headers: {
      ...privateHeaders,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    },
  });
}
