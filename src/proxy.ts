import { NextResponse, type NextRequest } from "next/server";

// Proteção simples por senha (HTTP Basic). Ativa quando APP_PASSWORD está definida.
export function proxy(req: NextRequest) {
  const senha = process.env.APP_PASSWORD;
  if (!senha) return NextResponse.next();
  const auth = req.headers.get("authorization") ?? "";
  if (auth.startsWith("Basic ")) {
    const cred = atob(auth.slice(6));
    if (cred.slice(cred.indexOf(":") + 1) === senha) return NextResponse.next();
  }
  return new NextResponse("Acesso restrito", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Financeiro"' } });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
