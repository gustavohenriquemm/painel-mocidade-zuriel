import { readFile } from "node:fs/promises";
import path from "node:path";
import { hasSession, privateHeaders } from "../access";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await hasSession(request))) {
    return new Response(null, { status: 303, headers: { ...privateHeaders, Location: "/avaliacao" } });
  }
  const dashboard = await readFile(path.join(process.cwd(), "app", "avaliacao", "demonstracao", "painel.html"), "utf8");
  return new Response(dashboard, {
    headers: {
      ...privateHeaders,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    },
  });
}
