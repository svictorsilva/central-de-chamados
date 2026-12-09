import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import type { Papel } from "./regras";

const COOKIE = "central_sessao";
const DURACAO_SEGUNDOS = 60 * 60 * 8;

export type DadosSessao = { usuarioId: number; papel: Papel };

function chave() {
  const segredo = process.env.SESSION_SECRET;
  if (!segredo || segredo.length < 32) {
    throw new Error("SESSION_SECRET precisa ter pelo menos 32 caracteres");
  }
  return new TextEncoder().encode(segredo);
}

export async function criarSessao(dados: DadosSessao) {
  const token = await new SignJWT(dados)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_SEGUNDOS}s`)
    .sign(chave());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_SEGUNDOS,
  });
}

export async function lerSessao(): Promise<DadosSessao | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify<DadosSessao>(token, chave());
    return { usuarioId: payload.usuarioId, papel: payload.papel };
  } catch {
    return null;
  }
}

export async function encerrarSessao() {
  (await cookies()).delete(COOKIE);
}
