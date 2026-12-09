"use client";

import { useActionState, useEffect, useRef } from "react";
import { comentar, type EstadoFormulario } from "@/app/acoes";

export function FormularioComentario({
  chamadoId,
  podeNotaInterna,
}: {
  chamadoId: number;
  podeNotaInterna: boolean;
}) {
  const [estado, acao, enviando] = useActionState<EstadoFormulario, FormData>(comentar, {});
  const formulario = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (estado.enviadoEm) formulario.current?.reset();
  }, [estado.enviadoEm]);

  return (
    <form ref={formulario} action={acao} className="mt-6 rounded-lg border border-linha bg-superficie p-4">
      <input type="hidden" name="chamadoId" value={chamadoId} />
      <label htmlFor="texto" className="rotulo">
        Responder
      </label>
      <textarea
        id="texto"
        name="texto"
        rows={3}
        required
        placeholder={
          podeNotaInterna
            ? "Escreva para o solicitante ou deixe uma nota para a equipe"
            : "Escreva para a equipe de TI"
        }
        className="w-full"
      />
      {estado.erro && (
        <p role="alert" className="mt-2 text-sm text-critica">
          {estado.erro}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        {podeNotaInterna ? (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="interna" className="size-4 p-0 accent-alerta" />
            Nota interna (o solicitante não vê)
          </label>
        ) : (
          <span />
        )}
        <button className="botao" disabled={enviando}>
          {enviando ? "Enviando…" : "Enviar resposta"}
        </button>
      </div>
    </form>
  );
}
