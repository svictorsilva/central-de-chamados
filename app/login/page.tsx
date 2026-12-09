import type { Metadata } from "next";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Entrar" };

export default function PaginaLogin() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1fr_minmax(420px,520px)]">
      <section className="hidden flex-col justify-between bg-lateral p-12 text-white lg:flex">
        <Marca />
        <div className="max-w-md">
          <p className="text-4xl leading-tight font-bold">Cada chamado com dono, prazo e histórico.</p>
          <p className="mt-4 text-white/70">
            A equipe de TI vê a fila em ordem de urgência, acompanha o prazo de cada atendimento e conversa
            com quem abriu o chamado no mesmo lugar.
          </p>
        </div>
        <ExemploDeFila />
      </section>

      <section className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mb-10 lg:hidden">
          <Marca escura />
        </div>
        <h1 className="text-2xl font-bold">Entrar</h1>
        <p className="mt-1 text-apagado">Use o e-mail da empresa.</p>
        <FormularioLogin />
      </section>
    </main>
  );
}

function Marca({ escura = false }: { escura?: boolean }) {
  return (
    <p className={`flex items-center gap-3 text-lg font-bold ${escura ? "text-tinta" : "text-white"}`}>
      <span className="grid size-9 place-items-center rounded-md bg-marca text-white" aria-hidden>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4 7h16M4 12h10M4 17h6" strokeLinecap="round" />
        </svg>
      </span>
      Central de Chamados
    </p>
  );
}

function ExemploDeFila() {
  const linhas = [
    { titulo: "Sistema de vendas com erro 500", cor: "bg-critica", largura: "88%" },
    { titulo: "VPN desconectando", cor: "bg-alta", largura: "62%" },
    { titulo: "Outlook pedindo senha", cor: "bg-media", largura: "24%" },
  ];
  return (
    <ul className="max-w-md space-y-3" aria-hidden>
      {linhas.map((linha) => (
        <li key={linha.titulo} className="rounded-md bg-white/6 px-4 py-3">
          <div className="flex items-center gap-3 text-sm">
            <span className={`size-2 rounded-full ${linha.cor}`} />
            {linha.titulo}
          </div>
          <div className="mt-2 h-1 rounded-full bg-white/10">
            <div className={`h-full rounded-full ${linha.cor}`} style={{ width: linha.largura }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
