"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  adicionarInteracao,
  alterarChamado,
  buscarCredenciais,
  criarChamado,
  usuarioAtual,
} from "@/lib/dados";
import { criarSessao, encerrarSessao } from "@/lib/sessao";
import { PRIORIDADES, STATUS } from "@/lib/regras";

export type EstadoFormulario = { erro?: string; campos?: Record<string, string>; enviadoEm?: number };

const esquemaLogin = z.object({
  email: z.email("Informe um e-mail válido").trim().toLowerCase(),
  senha: z.string().min(1, "Informe a senha"),
});

export async function entrar(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  const dados = esquemaLogin.safeParse(Object.fromEntries(formulario));
  if (!dados.success) return { erro: dados.error.issues[0].message };

  const credenciais = await buscarCredenciais(dados.data.email);
  const senhaConfere = credenciais && (await bcrypt.compare(dados.data.senha, credenciais.senhaHash));
  if (!credenciais || !senhaConfere) {
    return { erro: "E-mail ou senha incorretos.", campos: { email: dados.data.email } };
  }

  await criarSessao({ usuarioId: credenciais.id, papel: credenciais.papel });
  redirect("/");
}

export async function sair() {
  await encerrarSessao();
  redirect("/login");
}

const esquemaChamado = z.object({
  titulo: z.string().trim().min(5, "O título precisa ter pelo menos 5 caracteres").max(160),
  descricao: z.string().trim().min(10, "Descreva o problema com pelo menos 10 caracteres").max(5000),
  categoriaId: z.coerce.number().int().positive("Escolha uma categoria"),
  prioridade: z.enum(PRIORIDADES, "Escolha a prioridade"),
});

export async function abrirChamado(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  const entrada = Object.fromEntries(formulario) as Record<string, string>;
  const dados = esquemaChamado.safeParse(entrada);
  if (!dados.success) return { erro: dados.error.issues[0].message, campos: entrada };

  const id = await criarChamado(dados.data);
  redirect(`/chamados/${id}`);
}

const esquemaInteracao = z.object({
  chamadoId: z.coerce.number().int().positive(),
  texto: z.string().trim().min(2, "Escreva uma mensagem antes de enviar").max(5000),
  interna: z.literal("on").optional(),
});

export async function comentar(_: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  const dados = esquemaInteracao.safeParse(Object.fromEntries(formulario));
  if (!dados.success) return { erro: dados.error.issues[0].message };

  await adicionarInteracao(dados.data.chamadoId, dados.data.texto, dados.data.interna === "on");
  revalidatePath("/", "layout");
  return { enviadoEm: Date.now() };
}

const esquemaAlteracao = z.object({
  chamadoId: z.coerce.number().int().positive(),
  status: z.enum(STATUS).optional(),
  prioridade: z.enum(PRIORIDADES).optional(),
  tecnicoId: z
    .string()
    .optional()
    .transform((valor) => (valor === undefined ? undefined : valor === "" ? null : Number(valor))),
});

export async function atualizarChamado(formulario: FormData) {
  const dados = esquemaAlteracao.parse(Object.fromEntries(formulario));
  const { chamadoId, ...alteracoes } = dados;
  await alterarChamado(chamadoId, alteracoes);
  revalidatePath("/", "layout");
}

export async function assumirChamado(formulario: FormData) {
  const chamadoId = z.coerce.number().int().positive().parse(formulario.get("chamadoId"));
  const usuario = await usuarioAtual();
  await alterarChamado(chamadoId, { tecnicoId: usuario.id, status: "em_andamento" });
  revalidatePath("/", "layout");
}
