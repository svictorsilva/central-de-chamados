import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { assumirChamado, atualizarChamado } from "@/app/acoes";
import {
  buscarChamado,
  listarInteracoes,
  listarTecnicos,
  usuarioAtual,
  type Chamado,
  type Interacao,
  type Usuario,
} from "@/lib/dados";
import { formatarData, PRIORIDADES, ROTULO_PRIORIDADE, ROTULO_STATUS, STATUS } from "@/lib/regras";
import { BarraSla, SeloPrioridade, SeloStatus } from "@/components/selos";
import { FormularioComentario } from "./formulario-comentario";

type Parametros = Promise<{ id: string }>;

export default function PaginaDoChamado({ params }: { params: Parametros }) {
  return (
    <main className="px-5 py-8 sm:px-8 lg:px-10">
      <Link href="/" className="text-sm text-apagado underline-offset-4 hover:text-tinta hover:underline">
        Voltar para a fila
      </Link>
      <Suspense fallback={<div className="mt-6 h-[480px] animate-pulse rounded-lg bg-linha/40" />}>
        <DetalheDoChamado params={params} />
      </Suspense>
    </main>
  );
}

async function DetalheDoChamado({ params }: { params: Parametros }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [usuario, chamado] = await Promise.all([usuarioAtual(), buscarChamado(id)]);
  if (!chamado) notFound();

  const [interacoes, tecnicos] = await Promise.all([
    listarInteracoes(id),
    usuario.papel === "tecnico" ? listarTecnicos() : Promise.resolve([]),
  ]);
  const agora = new Date();

  return (
    <div className="mt-4 grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
      <article className="min-w-0">
        <header>
          <p className="text-sm text-apagado">
            Chamado #{chamado.id} · {chamado.categoria}
          </p>
          <h1 className="mt-1 text-2xl leading-snug font-bold text-balance">{chamado.titulo}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <SeloPrioridade prioridade={chamado.prioridade} />
            <SeloStatus status={chamado.status} />
          </div>
        </header>

        <section className="mt-6 rounded-lg border border-linha bg-superficie p-5">
          <p className="text-sm text-apagado">
            {chamado.solicitante} ({chamado.setor}) abriu em {formatarData(chamado.criadoEm)}
          </p>
          <p className="mt-3 leading-relaxed whitespace-pre-line">{chamado.descricao}</p>
        </section>

        <h2 className="mt-10 text-lg font-bold">Histórico</h2>
        <LinhaDoTempo interacoes={interacoes} />

        {chamado.status !== "fechado" && (
          <FormularioComentario chamadoId={chamado.id} podeNotaInterna={usuario.papel === "tecnico"} />
        )}
      </article>

      <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
        <section className="rounded-lg border border-linha bg-superficie p-5">
          <h2 className="font-bold">Prazo de atendimento</h2>
          <div className="mt-3">
            <BarraSla
              criadoEm={chamado.criadoEm}
              prazoEm={chamado.prazoEm}
              resolvidoEm={chamado.resolvidoEm}
              agora={agora}
            />
          </div>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-apagado">Prazo</dt>
            <dd>{formatarData(chamado.prazoEm)}</dd>
            <dt className="text-apagado">Responsável</dt>
            <dd>{chamado.tecnico ?? "Sem responsável"}</dd>
            {chamado.resolvidoEm && (
              <>
                <dt className="text-apagado">Resolvido</dt>
                <dd>{formatarData(chamado.resolvidoEm)}</dd>
              </>
            )}
          </dl>
        </section>

        {usuario.papel === "tecnico" ? (
          <PainelDoTecnico chamado={chamado} usuario={usuario} tecnicos={tecnicos} />
        ) : (
          <PainelDoSolicitante chamado={chamado} />
        )}
      </aside>
    </div>
  );
}

function LinhaDoTempo({ interacoes }: { interacoes: Interacao[] }) {
  return (
    <ol className="mt-4 space-y-4 border-l-2 border-linha pl-5">
      {interacoes.map((item) =>
        item.tipo === "evento" ? (
          <li key={item.id} className="relative text-sm text-apagado">
            <span
              className="absolute top-1.5 -left-[27px] size-3 rounded-full border-2 border-papel bg-linha"
              aria-hidden
            />
            <strong className="font-semibold text-tinta">{item.autor}</strong> {item.texto}
            <span className="ml-2 text-xs">{formatarData(item.criadoEm)}</span>
          </li>
        ) : (
          <li
            key={item.id}
            className={`relative rounded-lg border p-4 ${
              item.tipo === "nota_interna" ? "border-alerta/40 bg-alerta/8" : "border-linha bg-superficie"
            }`}
          >
            <span
              className={`absolute top-5 -left-[27px] size-3 rounded-full border-2 border-papel ${
                item.autorPapel === "tecnico" ? "bg-marca" : "bg-tinta"
              }`}
              aria-hidden
            />
            <p className="text-sm">
              <strong>{item.autor}</strong>
              <span className="ml-2 text-xs text-apagado">{formatarData(item.criadoEm)}</span>
              {item.tipo === "nota_interna" && (
                <span className="ml-2 text-xs font-semibold text-alerta">
                  Nota interna, só a equipe de TI vê
                </span>
              )}
            </p>
            <p className="mt-1.5 leading-relaxed whitespace-pre-line">{item.texto}</p>
          </li>
        ),
      )}
    </ol>
  );
}

function PainelDoTecnico({
  chamado,
  usuario,
  tecnicos,
}: {
  chamado: Chamado;
  usuario: Usuario;
  tecnicos: { id: number; nome: string }[];
}) {
  return (
    <section className="rounded-lg border border-linha bg-superficie p-5">
      <h2 className="font-bold">Atendimento</h2>

      {chamado.tecnicoId !== usuario.id && chamado.status !== "fechado" && (
        <form action={assumirChamado} className="mt-3">
          <input type="hidden" name="chamadoId" value={chamado.id} />
          <button className="botao w-full">Assumir chamado</button>
        </form>
      )}

      <form key={chamado.atualizadoEm.getTime()} action={atualizarChamado} className="mt-4 space-y-4">
        <input type="hidden" name="chamadoId" value={chamado.id} />
        <div>
          <label htmlFor="status" className="rotulo">
            Status
          </label>
          <select id="status" name="status" defaultValue={chamado.status} className="w-full">
            {STATUS.map((s) => (
              <option key={s} value={s}>
                {ROTULO_STATUS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="prioridade" className="rotulo">
            Prioridade
          </label>
          <select id="prioridade" name="prioridade" defaultValue={chamado.prioridade} className="w-full">
            {PRIORIDADES.map((p) => (
              <option key={p} value={p}>
                {ROTULO_PRIORIDADE[p]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="tecnicoId" className="rotulo">
            Responsável
          </label>
          <select id="tecnicoId" name="tecnicoId" defaultValue={chamado.tecnicoId ?? ""} className="w-full">
            <option value="">Sem responsável</option>
            {tecnicos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>
        </div>
        <button className="botao-secundario w-full">Salvar alterações</button>
      </form>
    </section>
  );
}

function PainelDoSolicitante({ chamado }: { chamado: Chamado }) {
  if (chamado.status !== "resolvido") {
    return (
      <p className="rounded-lg border border-linha bg-superficie p-5 text-sm text-apagado">
        A equipe de TI responde por aqui. Você recebe o retorno no histórico ao lado.
      </p>
    );
  }

  return (
    <section className="rounded-lg border border-ok/40 bg-ok/8 p-5">
      <h2 className="font-bold">O problema foi resolvido?</h2>
      <p className="mt-1 text-sm text-apagado">Confirme para encerrar ou reabra se ainda acontece.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <form action={atualizarChamado}>
          <input type="hidden" name="chamadoId" value={chamado.id} />
          <input type="hidden" name="status" value="fechado" />
          <button className="botao">Confirmar solução</button>
        </form>
        <form action={atualizarChamado}>
          <input type="hidden" name="chamadoId" value={chamado.id} />
          <input type="hidden" name="status" value="aberto" />
          <button className="botao-secundario">Reabrir chamado</button>
        </form>
      </div>
    </section>
  );
}
