import { acceptsCode, hasSession, makeSession, privateHeaders, unavailableStatus } from "./access";

export const dynamic = "force-dynamic";

function screen(message = "", status = 200) {
  const disabled = status === 410 || status === 503;
  return new Response(`<!doctype html>
<html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Avaliação UniFECAF | Mocidade Zuriel</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0e1011;color:#f7f7f7;font:16px system-ui}
main{box-sizing:border-box;width:min(92vw,430px);padding:32px;border:1px solid #70550f;border-radius:18px;background:#181a1a}
small{color:#ffcf56;font-weight:700}p{line-height:1.55;color:#d4d4d4}label{display:block}input,button{box-sizing:border-box;width:100%;margin-top:10px;border-radius:8px;padding:12px;font:inherit}input{background:#101211;border:1px solid #75756f;color:#fff}button{background:#ffbd00;border:0;color:#191509;font-weight:700;cursor:pointer}a{color:#ffd064}
</style>
<main><small>MOCIDADE ZURIEL</small><h1>Avaliação UniFECAF</h1>
<p>Demonstração acadêmica com cadastros, metas e valores fictícios. Acesso até 31 de dezembro de 2027.</p>
${message ? `<p role="status">${message}</p>` : ""}
${disabled ? "" : `<form method="post" action="/avaliacao"><label>Código de acesso<input type="password" name="code" autocomplete="current-password" required maxlength="128"></label><button type="submit">Abrir demonstração</button></form>`}
<p><a href="/">Voltar ao painel da liderança</a></p>
</main></html>`, { status, headers: { ...privateHeaders, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } });
}

function openDemo(session?: string) {
  const headers = new Headers({ ...privateHeaders, Location: "/avaliacao/demonstracao" });
  if (session) headers.set("Set-Cookie", session);
  return new Response(null, { status: 303, headers });
}

export async function GET(request: Request) {
  const status = unavailableStatus();
  if (status === 410) return screen("O período de avaliação terminou.", status);
  if (status) return screen("O acesso acadêmico está temporariamente indisponível.", status);
  if (await hasSession(request)) return openDemo();
  return screen();
}

export async function POST(request: Request) {
  if (unavailableStatus()) return GET(request);
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    return screen("Envie o código pelo formulário.", 415);
  }

  const code = (await request.formData()).get("code");
  if (typeof code !== "string" || !code || !(await acceptsCode(code))) {
    return screen("Código de acesso inválido.", 401);
  }
  return openDemo(await makeSession());
}
