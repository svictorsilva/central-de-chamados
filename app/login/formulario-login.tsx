"use client";

import { useActionState, useRef } from "react";
import { entrar, type EstadoFormulario } from "@/app/acoes";

const CONTAS_DEMO = [
  { email: "marina@central.dev", descricao: "Técnica de TI: vê toda a fila e atende" },
  { email: "ana@central.dev", descricao: "Solicitante do Financeiro: abre e acompanha" },
];

export function FormularioLogin() {
  const [estado, acao, enviando] = useActionState<EstadoFormulario, FormData>(entrar, {});
  const formulario = useRef<HTMLFormElement>(null);

  function preencher(email: string) {
    const campos = formulario.current?.elements;
    if (!campos) return;
    (campos.namedItem("email") as HTMLInputElement).value = email;
    (campos.namedItem("senha") as HTMLInputElement).value = "demo1234";
  }

  return (
    <>
      <form ref={formulario} action={acao} className="mt-8 space-y-5">
        <div>
          <label htmlFor="email" className="rotulo">
            E-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={estado.campos?.email}
            className="w-full"
          />
        </div>
        <div>
          <label htmlFor="senha" className="rotulo">
            Senha
          </label>
          <input
            id="senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            required
            className="w-full"
          />
        </div>

        {estado.erro && (
          <p role="alert" className="rounded-md bg-critica/10 px-3 py-2 text-sm text-critica">
            {estado.erro}
          </p>
        )}

        <button type="submit" className="botao w-full py-2.5" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>

      <div className="mt-10 border-t border-linha pt-6">
        <p className="text-sm font-semibold">Contas de demonstração</p>
        <p className="mt-0.5 text-sm text-apagado">Clique para preencher. A senha é demo1234.</p>
        <ul className="mt-3 space-y-2">
          {CONTAS_DEMO.map((conta) => (
            <li key={conta.email}>
              <button
                type="button"
                onClick={() => preencher(conta.email)}
                className="w-full rounded-md border border-linha bg-superficie px-3 py-2 text-left text-sm transition-colors hover:border-marca"
              >
                <span className="block font-semibold">{conta.email}</span>
                <span className="text-apagado">{conta.descricao}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
