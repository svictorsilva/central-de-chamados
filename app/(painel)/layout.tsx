import { Suspense } from "react";
import { sair } from "@/app/acoes";
import { usuarioAtual } from "@/lib/dados";
import { ListaDeLinks, Navegacao } from "./navegacao";

export default function LayoutDoPainel({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="flex flex-col bg-lateral text-white lg:sticky lg:top-0 lg:h-dvh">
        <div className="flex items-center justify-between gap-4 px-5 py-4 lg:block lg:py-6">
          <p className="flex items-center gap-2.5 font-bold">
            <span className="grid size-8 place-items-center rounded-md bg-marca" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M4 7h16M4 12h10M4 17h6" strokeLinecap="round" />
              </svg>
            </span>
            Central de Chamados
          </p>
          <form action={sair} className="lg:hidden">
            <button className="text-sm text-white/70 hover:text-white">Sair</button>
          </form>
        </div>
        <Suspense fallback={<ListaDeLinks caminho={null} />}>
          <Navegacao />
        </Suspense>
        <div className="mt-auto hidden border-t border-white/10 p-5 lg:block">
          <Suspense fallback={<div className="h-10 animate-pulse rounded bg-white/10" />}>
            <CartaoDoUsuario />
          </Suspense>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

async function CartaoDoUsuario() {
  const usuario = await usuarioAtual();
  return (
    <div>
      <p className="truncate text-sm font-semibold">{usuario.nome}</p>
      <p className="text-xs text-white/60">
        {usuario.papel === "tecnico" ? "Técnico de TI" : `Solicitante · ${usuario.setor}`}
      </p>
      <form action={sair} className="mt-3">
        <button className="text-sm text-white/70 underline-offset-4 hover:text-white hover:underline">
          Sair
        </button>
      </form>
    </div>
  );
}
