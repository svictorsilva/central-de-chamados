import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "./db";
import { lerSessao } from "./sessao";
import {
  calcularPrazo,
  ROTULO_PRIORIDADE,
  ROTULO_STATUS,
  STATUS_ATIVOS,
  type Papel,
  type Prioridade,
  type Status,
} from "./regras";

export type Usuario = { id: number; nome: string; email: string; papel: Papel; setor: string };

export type ChamadoResumo = {
  id: number;
  titulo: string;
  status: Status;
  prioridade: Prioridade;
  categoria: string;
  solicitante: string;
  setor: string;
  tecnico: string | null;
  criadoEm: Date;
  prazoEm: Date;
  resolvidoEm: Date | null;
};

export type Chamado = ChamadoResumo & {
  descricao: string;
  categoriaId: number;
  solicitanteId: number;
  tecnicoId: number | null;
  atualizadoEm: Date;
};

export type Interacao = {
  id: number;
  tipo: "comentario" | "nota_interna" | "evento";
  texto: string;
  autor: string;
  autorPapel: Papel;
  criadoEm: Date;
};

export type Filtros = {
  visao: "ativos" | "atrasados" | Status | "todos";
  prioridade?: Prioridade;
  busca?: string;
  meus?: boolean;
};

export const usuarioAtual = cache(async (): Promise<Usuario> => {
  const sessao = await lerSessao();
  if (!sessao) redirect("/login");

  const [linhas] = await db().execute<RowDataPacket[]>(
    "SELECT id, nome, email, papel, setor FROM usuarios WHERE id = ?",
    [sessao.usuarioId],
  );
  if (!linhas[0]) redirect("/login");
  return linhas[0] as Usuario;
});

export async function buscarCredenciais(email: string) {
  const [linhas] = await db().execute<RowDataPacket[]>(
    "SELECT id, papel, senha_hash AS senhaHash FROM usuarios WHERE email = ?",
    [email],
  );
  return (linhas[0] as { id: number; papel: Papel; senhaHash: string } | undefined) ?? null;
}

const SELECT_CHAMADO = `
  SELECT c.id, c.titulo, c.descricao, c.status, c.prioridade,
         c.categoria_id AS categoriaId, cat.nome AS categoria,
         c.solicitante_id AS solicitanteId, s.nome AS solicitante, s.setor,
         c.tecnico_id AS tecnicoId, t.nome AS tecnico,
         c.criado_em AS criadoEm, c.atualizado_em AS atualizadoEm,
         c.prazo_em AS prazoEm, c.resolvido_em AS resolvidoEm
  FROM chamados c
  JOIN categorias cat ON cat.id = c.categoria_id
  JOIN usuarios s ON s.id = c.solicitante_id
  LEFT JOIN usuarios t ON t.id = c.tecnico_id`;

function escopoDoUsuario(usuario: Usuario) {
  return usuario.papel === "solicitante"
    ? { sql: "c.solicitante_id = ?", valores: [usuario.id] }
    : { sql: "1 = 1", valores: [] as number[] };
}

export async function listarChamados(filtros: Filtros): Promise<ChamadoResumo[]> {
  const usuario = await usuarioAtual();
  const escopo = escopoDoUsuario(usuario);
  const condicoes = [escopo.sql];
  const valores: (string | number)[] = [...escopo.valores];

  if (filtros.visao === "ativos") {
    condicoes.push(`c.status IN (${STATUS_ATIVOS.map(() => "?").join(",")})`);
    valores.push(...STATUS_ATIVOS);
  } else if (filtros.visao === "atrasados") {
    condicoes.push(
      `c.status IN (${STATUS_ATIVOS.map(() => "?").join(",")}) AND c.prazo_em < UTC_TIMESTAMP()`,
    );
    valores.push(...STATUS_ATIVOS);
  } else if (filtros.visao !== "todos") {
    condicoes.push("c.status = ?");
    valores.push(filtros.visao);
  }

  if (filtros.prioridade) {
    condicoes.push("c.prioridade = ?");
    valores.push(filtros.prioridade);
  }
  if (filtros.meus && usuario.papel === "tecnico") {
    condicoes.push("c.tecnico_id = ?");
    valores.push(usuario.id);
  }
  if (filtros.busca) {
    condicoes.push("(c.titulo LIKE ? OR c.descricao LIKE ? OR CAST(c.id AS CHAR) = ?)");
    valores.push(`%${filtros.busca}%`, `%${filtros.busca}%`, filtros.busca.replace("#", ""));
  }

  const [linhas] = await db().query<RowDataPacket[]>(
    `${SELECT_CHAMADO}
     WHERE ${condicoes.join(" AND ")}
     ORDER BY c.status IN ('resolvido', 'fechado'),
              FIELD(c.prioridade, 'critica', 'alta', 'media', 'baixa'),
              c.prazo_em
     LIMIT 200`,
    valores,
  );
  return linhas as ChamadoResumo[];
}

export async function resumoDaFila() {
  const usuario = await usuarioAtual();
  const escopo = escopoDoUsuario(usuario);

  const [linhas] = await db().query<RowDataPacket[]>(
    `SELECT
       SUM(c.status IN ('aberto', 'em_andamento', 'aguardando')) AS ativos,
       SUM(c.status = 'aberto') AS aberto,
       SUM(c.status = 'em_andamento') AS em_andamento,
       SUM(c.status = 'aguardando') AS aguardando,
       SUM(c.status IN ('aberto', 'em_andamento', 'aguardando') AND c.prazo_em < UTC_TIMESTAMP()) AS atrasados,
       SUM(c.status = 'resolvido') AS resolvido,
       SUM(c.status = 'fechado') AS fechado,
       COUNT(*) AS todos
     FROM chamados c
     WHERE ${escopo.sql}`,
    escopo.valores,
  );

  const totais = linhas[0] ?? {};
  return Object.fromEntries(
    Object.entries(totais).map(([chave, valor]) => [chave, Number(valor ?? 0)]),
  ) as Record<Filtros["visao"], number>;
}

export async function buscarChamado(id: number): Promise<Chamado | null> {
  const usuario = await usuarioAtual();
  const escopo = escopoDoUsuario(usuario);
  const [linhas] = await db().query<RowDataPacket[]>(`${SELECT_CHAMADO} WHERE c.id = ? AND ${escopo.sql}`, [
    id,
    ...escopo.valores,
  ]);
  return (linhas[0] as Chamado | undefined) ?? null;
}

export async function listarInteracoes(chamadoId: number): Promise<Interacao[]> {
  const usuario = await usuarioAtual();
  const ocultarNotas = usuario.papel === "solicitante" ? "AND i.tipo <> 'nota_interna'" : "";
  const [linhas] = await db().query<RowDataPacket[]>(
    `SELECT i.id, i.tipo, i.texto, i.criado_em AS criadoEm, u.nome AS autor, u.papel AS autorPapel
     FROM interacoes i
     JOIN usuarios u ON u.id = i.autor_id
     WHERE i.chamado_id = ? ${ocultarNotas}
     ORDER BY i.criado_em, i.id`,
    [chamadoId],
  );
  return linhas as Interacao[];
}

export async function listarCategorias() {
  const [linhas] = await db().query<RowDataPacket[]>("SELECT id, nome FROM categorias ORDER BY nome");
  return linhas as { id: number; nome: string }[];
}

export async function listarTecnicos() {
  const [linhas] = await db().query<RowDataPacket[]>(
    "SELECT id, nome FROM usuarios WHERE papel = 'tecnico' ORDER BY nome",
  );
  return linhas as { id: number; nome: string }[];
}

async function emTransacao<T>(trabalho: (conexao: PoolConnection) => Promise<T>): Promise<T> {
  const conexao = await db().getConnection();
  try {
    await conexao.beginTransaction();
    const resultado = await trabalho(conexao);
    await conexao.commit();
    return resultado;
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}

async function registrar(
  conexao: PoolConnection,
  chamadoId: number,
  autorId: number,
  tipo: Interacao["tipo"],
  texto: string,
  quando: Date,
) {
  await conexao.execute(
    "INSERT INTO interacoes (chamado_id, autor_id, tipo, texto, criado_em) VALUES (?, ?, ?, ?, ?)",
    [chamadoId, autorId, tipo, texto, quando],
  );
}

export async function criarChamado(dados: {
  titulo: string;
  descricao: string;
  categoriaId: number;
  prioridade: Prioridade;
}) {
  const usuario = await usuarioAtual();
  const agora = new Date();

  return emTransacao(async (conexao) => {
    const [resultado] = await conexao.execute<ResultSetHeader>(
      `INSERT INTO chamados
         (titulo, descricao, prioridade, categoria_id, solicitante_id, criado_em, atualizado_em, prazo_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        dados.titulo,
        dados.descricao,
        dados.prioridade,
        dados.categoriaId,
        usuario.id,
        agora,
        agora,
        calcularPrazo(agora, dados.prioridade),
      ],
    );
    await registrar(conexao, resultado.insertId, usuario.id, "evento", "abriu o chamado", agora);
    return resultado.insertId;
  });
}

export async function adicionarInteracao(chamadoId: number, texto: string, interna: boolean) {
  const usuario = await usuarioAtual();
  const chamado = await buscarChamado(chamadoId);
  if (!chamado) throw new Error("Chamado não encontrado");

  const tipo = interna && usuario.papel === "tecnico" ? "nota_interna" : "comentario";
  const agora = new Date();

  await emTransacao(async (conexao) => {
    await registrar(conexao, chamadoId, usuario.id, tipo, texto, agora);

    const respostaDoSolicitante = usuario.papel === "solicitante" && chamado.status === "aguardando";
    await conexao.execute(
      `UPDATE chamados SET atualizado_em = ?, status = IF(?, 'em_andamento', status) WHERE id = ?`,
      [agora, respostaDoSolicitante, chamadoId],
    );
    if (respostaDoSolicitante) {
      await registrar(
        conexao,
        chamadoId,
        usuario.id,
        "evento",
        "respondeu e o chamado voltou para Em andamento",
        agora,
      );
    }
  });
}

export type Alteracoes = { status?: Status; prioridade?: Prioridade; tecnicoId?: number | null };

const TRANSICOES_DO_SOLICITANTE: Partial<Record<Status, Status[]>> = {
  resolvido: ["fechado", "aberto"],
};

export async function alterarChamado(chamadoId: number, alteracoes: Alteracoes) {
  const usuario = await usuarioAtual();
  const chamado = await buscarChamado(chamadoId);
  if (!chamado) throw new Error("Chamado não encontrado");

  if (usuario.papel === "solicitante") {
    const permitido = TRANSICOES_DO_SOLICITANTE[chamado.status] ?? [];
    const pedidoValido =
      alteracoes.status &&
      permitido.includes(alteracoes.status) &&
      alteracoes.prioridade === undefined &&
      alteracoes.tecnicoId === undefined;
    if (!pedidoValido) throw new Error("Você não tem permissão para essa alteração");
  }

  const agora = new Date();
  const eventos: string[] = [];
  const campos: string[] = ["atualizado_em = ?"];
  const valores: (string | number | Date | null)[] = [agora];

  if (alteracoes.status && alteracoes.status !== chamado.status) {
    campos.push("status = ?", "resolvido_em = ?");
    const resolvido = alteracoes.status === "resolvido" || alteracoes.status === "fechado";
    valores.push(alteracoes.status, resolvido ? (chamado.resolvidoEm ?? agora) : null);
    eventos.push(`mudou o status para ${ROTULO_STATUS[alteracoes.status]}`);
  }

  if (alteracoes.prioridade && alteracoes.prioridade !== chamado.prioridade) {
    campos.push("prioridade = ?", "prazo_em = ?");
    valores.push(alteracoes.prioridade, calcularPrazo(chamado.criadoEm, alteracoes.prioridade));
    eventos.push(`mudou a prioridade para ${ROTULO_PRIORIDADE[alteracoes.prioridade]}`);
  }

  if (alteracoes.tecnicoId !== undefined && alteracoes.tecnicoId !== chamado.tecnicoId) {
    campos.push("tecnico_id = ?");
    valores.push(alteracoes.tecnicoId);
    if (alteracoes.tecnicoId === null) {
      eventos.push("removeu o técnico responsável");
    } else if (alteracoes.tecnicoId === usuario.id) {
      eventos.push("assumiu o chamado");
    } else {
      const tecnicos = await listarTecnicos();
      const nome = tecnicos.find((t) => t.id === alteracoes.tecnicoId)?.nome;
      if (!nome) throw new Error("Técnico inválido");
      eventos.push(`encaminhou para ${nome}`);
    }
  }

  if (eventos.length === 0) return;

  await emTransacao(async (conexao) => {
    await conexao.execute(`UPDATE chamados SET ${campos.join(", ")} WHERE id = ?`, [...valores, chamadoId]);
    for (const evento of eventos) {
      await registrar(conexao, chamadoId, usuario.id, "evento", evento, agora);
    }
  });
}
