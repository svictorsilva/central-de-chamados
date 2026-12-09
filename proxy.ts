import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_SESSAO = "central_sessao";

async function sessaoValida(token: string | undefined) {
  if (!token) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET));
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/login") return NextResponse.next();

  if (!(await sessaoValida(request.cookies.get(COOKIE_SESSAO)?.value))) {
    const resposta = NextResponse.redirect(new URL("/login", request.url));
    resposta.cookies.delete(COOKIE_SESSAO);
    return resposta;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|ico|webp)$).*)"],
};
