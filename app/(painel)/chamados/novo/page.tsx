import { Suspense } from "react";
import type { Metadata } from "next";
import { listarCategorias, usuarioAtual } from "@/lib/dados";
import { FormularioChamado } from "./formulario-chamado";

export const metadata: Metadata = { title: "Abrir chamado" };

export default function PaginaNovoChamado() {
  return (
    <main className="px-5 py-8 sm:px-8 lg:px-10">
      <h1 className="text-2xl font-bold">Abrir chamado</h1>
      <p className="mt-1 max-w-xl text-apagado">
        Conte o que aconteceu e desde quando. Quanto mais detalhes, mais rápido a equipe resolve.
      </p>
      <Suspense fallback={<div className="mt-8 h-96 max-w-2xl animate-pulse rounded-lg bg-linha/40" />}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  await usuarioAtual();
  const categorias = await listarCategorias();
  return <FormularioChamado categorias={categorias} />;
}
