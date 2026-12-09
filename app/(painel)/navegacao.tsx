"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", rotulo: "Fila de chamados" },
  { href: "/chamados/novo", rotulo: "Abrir chamado" },
];

function estaAtivo(href: string, caminho: string | null) {
  if (!caminho) return false;
  if (href === "/")
    return caminho === "/" || (caminho.startsWith("/chamados/") && caminho !== "/chamados/novo");
  return caminho === href;
}

export function ListaDeLinks({ caminho }: { caminho: string | null }) {
  return (
    <nav aria-label="Principal" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
      {LINKS.map((link) => {
        const ativo = estaAtivo(link.href, caminho);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={ativo ? "page" : undefined}
            className={`rounded-md px-3 py-2 text-sm whitespace-nowrap transition-colors ${
              ativo
                ? "bg-white/12 font-semibold text-white"
                : "text-white/70 hover:bg-white/6 hover:text-white"
            }`}
          >
            {link.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}

export function Navegacao() {
  return <ListaDeLinks caminho={usePathname()} />;
}
