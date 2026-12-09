"use client";

import { useActionState, useState } from "react";
import { abrirChamado, type EstadoFormulario } from "@/app/acoes";
import { HORAS_SLA, PRIORIDADES, ROTULO_PRIORIDADE, type Prioridade } from "@/lib/regras";

const AJUDA_PRIORIDADE: Record<Prioridade, string> = {
  critica: "Ninguém do setor consegue trabalhar.",
  alta: "Você está parado, mas há alternativa para o setor.",
  media: "Atrapalha, mas dá para seguir trabalhando.",
  baixa: "Pedido ou melhoria sem urgência.",
};

export function FormularioChamado({ categorias }: { categorias: { id: number; nome: string }[] }) {
  const [estado, acao, enviando] = useActionState<EstadoFormulario, FormData>(abrirChamado, {});
  const [prioridade, setPrioridade] = useState<Prioridade>(
    (estado.campos?.prioridade as Prioridade) ?? "media",
  );

  return (
    <form action={acao} className="mt-8 max-w-2xl space-y-6 rounded-lg border border-linha bg-superficie p-6">
      <div>
        <label htmlFor="titulo" className="rotulo">
          Resumo do problema
        </label>
        <input
          id="titulo"
          name="titulo"
          required
          minLength={5}
          maxLength={160}
          placeholder="Ex.: Impressora do financeiro imprime páginas em branco"
          defaultValue={estado.campos?.titulo}
          className="w-full"
        />
      </div>

      <div>
        <label htmlFor="categoriaId" className="rotulo">
          Categoria
        </label>
        <select
          id="categoriaId"
          name="categoriaId"
          required
          defaultValue={estado.campos?.categoriaId ?? ""}
          className="w-full sm:w-72"
        >
          <option value="" disabled>
            Escolha uma categoria
          </option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="rotulo">Impacto</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PRIORIDADES.map((p) => (
            <label
              key={p}
              className={`flex cursor-pointer gap-3 rounded-md border px-3 py-2.5 transition-colors ${
                prioridade === p ? "border-marca bg-marca/5" : "border-linha hover:border-tinta/30"
              }`}
            >
              <input
                type="radio"
                name="prioridade"
                value={p}
                checked={prioridade === p}
                onChange={() => setPrioridade(p)}
                className="mt-1 size-4 p-0 accent-marca"
              />
              <span>
                <span className="block text-sm font-semibold">
                  {ROTULO_PRIORIDADE[p]}
                  <span className="ml-2 font-normal text-apagado">até {HORAS_SLA[p]} h</span>
                </span>
                <span className="text-sm text-apagado">{AJUDA_PRIORIDADE[p]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="descricao" className="rotulo">
          Descrição
        </label>
        <textarea
          id="descricao"
          name="descricao"
          required
          minLength={10}
          rows={6}
          placeholder="O que aparece na tela, desde quando acontece e o que você já tentou."
          defaultValue={estado.campos?.descricao}
          className="w-full"
        />
      </div>

      {estado.erro && (
        <p role="alert" className="rounded-md bg-critica/10 px-3 py-2 text-sm text-critica">
          {estado.erro}
        </p>
      )}

      <div className="flex justify-end">
        <button type="submit" className="botao" disabled={enviando}>
          {enviando ? "Abrindo…" : "Abrir chamado"}
        </button>
      </div>
    </form>
  );
}
