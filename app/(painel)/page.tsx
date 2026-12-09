import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { listarChamados, resumoDaFila, usuarioAtual, type Filtros } from "@/lib/dados";
import { PRIORIDADES, ROTULO_PRIORIDADE, type Prioridade } from "@/lib/regras";
import { BarraSla, SeloPrioridade, SeloStatus } from "@/components/selos";

export const metadata: Metadata = { title: "Fila de chamados" };

type Parametros = Promise<Record<string, string | string[] | undefined>>;

const VISOES: { valor: Filtros["visao"]; rotulo: string }[] = [
  { valor: "ativos", rotulo: "Ativos" },
  { valor: "atrasados", rotulo: "Atrasados" },
  { valor: "aberto", rotulo: "Sem atendimento" },
  { valor: "em_andamento", rotulo: "Em andamento" },
  { valor: "aguardando", rotulo: "Aguardando usuário" },
  { valor: "resolvido", rotulo: "Resolvidos" },
  { valor: "todos", rotulo: "Todos" },
];

function lerFiltros(parametros: Awaited<Parametros>): Filtros {
  const texto = (chave: string) => {
    const valor = parametros[chave];
    return (Array.isArray(valor) ? valor[0] : valor)?.trim() || undefined;
  };
  const visao = texto("visao");
  const prioridade = texto("prioridade");

  return {
    visao: VISOES.some((v) => v.valor === visao) ? (visao as Filtros["visao"]) : "ativos",
    prioridade: PRIORIDADES.includes(prioridade as Prioridade) ? (prioridade as Prioridade) : undefined,
    busca: texto("busca")?.slice(0, 100),
    meus: texto("meus") === "1",
  };
}

export default function PaginaDaFila({ searchParams }: { searchParams: Parametros }) {
  return (
    <main className="px-5 py-8 sm:px-8 lg:px-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Fila de chamados</h1>
          <p className="mt-1 text-apagado">Ordenada por prioridade e pelo prazo mais próximo.</p>
        </div>
        <Link href="/chamados/novo" className="botao">
          Abrir chamado
        </Link>
      </header>

      <Suspense fallback={<EsqueletoDaFila />}>
        <Fila searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Fila({ searchParams }: { searchParams: Parametros }) {
  const filtros = lerFiltros(await searchParams);
  const [usuario, resumo, chamados] = await Promise.all([
    usuarioAtual(),
    resumoDaFila(),
    listarChamados(filtros),
  ]);
  const agora = new Date();

  const linkDaVisao = (visao: Filtros["visao"]) => {
    const busca = new URLSearchParams();
    if (visao !== "ativos") busca.set("visao", visao);
    if (filtros.prioridade) busca.set("prioridade", filtros.prioridade);
    if (filtros.busca) busca.set("busca", filtros.busca);
    if (filtros.meus) busca.set("meus", "1");
    const texto = busca.toString();
    return texto ? `/?${texto}` : "/";
  };

  return (
    <>
      <nav aria-label="Visões da fila" className="mt-8 flex gap-1 overflow-x-auto border-b border-linha">
        {VISOES.map((visao) => {
          const ativa = filtros.visao === visao.valor;
          const total = resumo[visao.valor] ?? 0;
          const destaque = visao.valor === "atrasados" && total > 0;
          return (
            <Link
              key={visao.valor}
              href={linkDaVisao(visao.valor)}
              aria-current={ativa ? "page" : undefined}
              className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm whitespace-nowrap transition-colors ${
                ativa
                  ? "border-marca font-semibold text-tinta"
                  : "border-transparent text-apagado hover:text-tinta"
              }`}
            >
              {visao.rotulo}
              <span
                className={`rounded-full px-1.5 text-xs font-semibold ${
                  destaque ? "bg-estouro text-white" : "bg-linha/70 text-tinta"
                }`}
              >
                {total}
              </span>
            </Link>
          );
        })}
      </nav>

      <form className="mt-5 flex flex-wrap items-center gap-3" role="search">
        {filtros.visao !== "ativos" && <input type="hidden" name="visao" value={filtros.visao} />}
        <label className="sr-only" htmlFor="busca">
          Buscar
        </label>
        <input
          id="busca"
          name="busca"
          type="search"
          placeholder="Buscar por título, descrição ou número"
          defaultValue={filtros.busca}
          className="w-full sm:w-80"
        />
        <label className="sr-only" htmlFor="prioridade">
          Prioridade
        </label>
        <select id="prioridade" name="prioridade" defaultValue={filtros.prioridade ?? ""}>
          <option value="">Todas as prioridades</option>
          {PRIORIDADES.map((p) => (
            <option key={p} value={p}>
              {ROTULO_PRIORIDADE[p]}
            </option>
          ))}
        </select>
        {usuario.papel === "tecnico" && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="meus"
              value="1"
              defaultChecked={filtros.meus}
              className="size-4 p-0"
            />
            Só os meus
          </label>
        )}
        <button className="botao-secundario">Filtrar</button>
        {(filtros.busca || filtros.prioridade || filtros.meus) && (
          <Link
            href={filtros.visao === "ativos" ? "/" : `/?visao=${filtros.visao}`}
            className="text-sm text-apagado underline underline-offset-4"
          >
            Limpar filtros
          </Link>
        )}
      </form>

      {chamados.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-linha bg-superficie px-6 py-14 text-center">
          <p className="font-semibold">Nenhum chamado nesta visão.</p>
          <p className="mt-1 text-sm text-apagado">
            Troque a visão acima, limpe os filtros ou abra um chamado novo.
          </p>
        </div>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-linha rounded-lg border border-linha bg-superficie md:hidden">
            {chamados.map((chamado) => (
              <li key={chamado.id} className="relative p-4">
                <Link href={`/chamados/${chamado.id}`} className="font-semibold after:absolute after:inset-0">
                  <span className="mr-2 text-apagado">#{chamado.id}</span>
                  {chamado.titulo}
                </Link>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <SeloPrioridade prioridade={chamado.prioridade} />
                  <SeloStatus status={chamado.status} />
                </div>
                <p className="mt-2 text-xs text-apagado">
                  {chamado.categoria} · {chamado.tecnico ?? "Sem responsável"}
                </p>
                <div className="mt-3">
                  <BarraSla
                    criadoEm={chamado.criadoEm}
                    prazoEm={chamado.prazoEm}
                    resolvidoEm={chamado.resolvidoEm}
                    agora={agora}
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-6 hidden overflow-x-auto rounded-lg border border-linha bg-superficie md:block">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-linha text-xs text-apagado">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Chamado
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Prioridade
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Responsável
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Prazo (SLA)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linha">
                {chamados.map((chamado) => (
                  <tr key={chamado.id} className="group relative transition-colors hover:bg-papel/60">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/chamados/${chamado.id}`}
                        className="font-semibold after:absolute after:inset-0 group-hover:text-marca"
                      >
                        <span className="mr-2 text-apagado">#{chamado.id}</span>
                        {chamado.titulo}
                      </Link>
                      <p className="mt-0.5 text-xs text-apagado">
                        {chamado.categoria} · {chamado.solicitante} ({chamado.setor})
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <SeloPrioridade prioridade={chamado.prioridade} />
                    </td>
                    <td className="px-4 py-3.5">
                      <SeloStatus status={chamado.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      {chamado.tecnico ?? <span className="text-apagado">Sem responsável</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      <BarraSla
                        criadoEm={chamado.criadoEm}
                        prazoEm={chamado.prazoEm}
                        resolvidoEm={chamado.resolvidoEm}
                        agora={agora}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function EsqueletoDaFila() {
  return (
    <div className="mt-8 space-y-3" aria-busy="true" aria-label="Carregando a fila">
      <div className="h-10 animate-pulse rounded bg-linha/60" />
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded bg-linha/40" />
      ))}
    </div>
  );
}
