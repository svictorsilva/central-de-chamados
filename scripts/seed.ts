import { readFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { configDoBanco } from "../lib/config-banco";
import { calcularPrazo, type Prioridade, type Status } from "../lib/regras";

const SENHA_DEMO = "demo1234";
const HORA = 60 * 60 * 1000;

const usuarios = [
  { nome: "Marina Costa", email: "marina@central.dev", papel: "tecnico", setor: "TI" },
  { nome: "Rafael Lima", email: "rafael@central.dev", papel: "tecnico", setor: "TI" },
  { nome: "Bruno Andrade", email: "bruno@central.dev", papel: "tecnico", setor: "TI" },
  { nome: "Ana Ribeiro", email: "ana@central.dev", papel: "solicitante", setor: "Financeiro" },
  { nome: "Carlos Mendes", email: "carlos@central.dev", papel: "solicitante", setor: "Vendas" },
  { nome: "Juliana Prado", email: "juliana@central.dev", papel: "solicitante", setor: "RH" },
  { nome: "Pedro Nogueira", email: "pedro@central.dev", papel: "solicitante", setor: "Logística" },
  { nome: "Larissa Teles", email: "larissa@central.dev", papel: "solicitante", setor: "Marketing" },
] as const;

const categorias = [
  "Acesso e senhas",
  "Hardware",
  "Impressoras",
  "Rede e VPN",
  "E-mail",
  "Sistemas internos",
  "Software",
];

type Modelo = {
  titulo: string;
  descricao: string;
  categoria: string;
  prioridade: Prioridade;
  status: Status;
  horasAtras: number;
  solicitante: string;
  tecnico?: string;
  conversa?: [autor: string, texto: string, interna?: boolean][];
};

const modelos: Modelo[] = [
  {
    titulo: "Sistema de vendas retorna erro 500 ao fechar pedido",
    descricao:
      "Desde as 9h, ao clicar em Finalizar pedido aparece Erro 500. A equipe inteira está parada e temos entregas para hoje.",
    categoria: "Sistemas internos",
    prioridade: "critica",
    status: "em_andamento",
    horasAtras: 3.2,
    solicitante: "carlos@central.dev",
    tecnico: "marina@central.dev",
    conversa: [
      ["marina@central.dev", "Já estou olhando. O log mostra timeout na conexão com o banco de pedidos."],
      [
        "marina@central.dev",
        "Pool de conexões esgotado depois do deploy de ontem. Vou subir a correção.",
        true,
      ],
    ],
  },
  {
    titulo: "VPN desconecta a cada 10 minutos",
    descricao:
      "Trabalhando de casa, a VPN cai a cada 10 minutos e preciso reconectar. Já reiniciei o roteador.",
    categoria: "Rede e VPN",
    prioridade: "alta",
    status: "aberto",
    horasAtras: 9.5,
    solicitante: "pedro@central.dev",
  },
  {
    titulo: "Sem acesso à pasta compartilhada do RH",
    descricao: "Ao abrir \\\\arquivos\\rh aparece Acesso negado. Ontem funcionava normalmente.",
    categoria: "Acesso e senhas",
    prioridade: "alta",
    status: "em_andamento",
    horasAtras: 6.4,
    solicitante: "juliana@central.dev",
    tecnico: "rafael@central.dev",
    conversa: [
      [
        "rafael@central.dev",
        "Seu usuário saiu do grupo RH-Arquivos na sincronização de ontem. Estou corrigindo.",
      ],
    ],
  },
  {
    titulo: "Impressora do financeiro imprime páginas em branco",
    descricao: "A HP do financeiro puxa o papel, mas sai tudo em branco. Já troquei o toner.",
    categoria: "Impressoras",
    prioridade: "media",
    status: "aguardando",
    horasAtras: 20,
    solicitante: "ana@central.dev",
    tecnico: "bruno@central.dev",
    conversa: [
      ["bruno@central.dev", "Pode me dizer o modelo exato que aparece na etiqueta da frente da impressora?"],
    ],
  },
  {
    titulo: "Outlook pede senha o tempo todo",
    descricao: "O Outlook abre uma janela pedindo a senha várias vezes por hora, mesmo com a senha correta.",
    categoria: "E-mail",
    prioridade: "media",
    status: "aberto",
    horasAtras: 4,
    solicitante: "larissa@central.dev",
  },
  {
    titulo: "Preparar notebook para colaboradora nova do marketing",
    descricao:
      "A Fernanda começa na segunda. Precisa de notebook com Adobe, Office e acesso às pastas do marketing.",
    categoria: "Hardware",
    prioridade: "baixa",
    status: "em_andamento",
    horasAtras: 30,
    solicitante: "larissa@central.dev",
    tecnico: "bruno@central.dev",
  },
  {
    titulo: "Reset de senha do ERP",
    descricao: "Errei a senha três vezes e o ERP bloqueou meu usuário.",
    categoria: "Acesso e senhas",
    prioridade: "alta",
    status: "resolvido",
    horasAtras: 26,
    solicitante: "ana@central.dev",
    tecnico: "rafael@central.dev",
    conversa: [["rafael@central.dev", "Usuário desbloqueado e senha provisória enviada por SMS."]],
  },
  {
    titulo: "Wi-Fi da sala de reunião muito lento",
    descricao: "Nas reuniões com cliente a chamada de vídeo trava. Na sala 2 o Wi-Fi fica abaixo de 2 Mbps.",
    categoria: "Rede e VPN",
    prioridade: "media",
    status: "aberto",
    horasAtras: 27,
    solicitante: "carlos@central.dev",
  },
  {
    titulo: "Instalar Power BI Desktop",
    descricao: "Preciso do Power BI Desktop para montar os relatórios de vendas do trimestre.",
    categoria: "Software",
    prioridade: "baixa",
    status: "aberto",
    horasAtras: 50,
    solicitante: "carlos@central.dev",
  },
  {
    titulo: "Monitor piscando na estação 14",
    descricao: "O monitor da esquerda pisca e apaga sozinho algumas vezes por dia.",
    categoria: "Hardware",
    prioridade: "baixa",
    status: "fechado",
    horasAtras: 120,
    solicitante: "pedro@central.dev",
    tecnico: "bruno@central.dev",
    conversa: [["bruno@central.dev", "Cabo HDMI trocado. Pode acompanhar e me avisar se voltar."]],
  },
  {
    titulo: "Relatório de estoque não abre no sistema logístico",
    descricao: "O relatório de posição de estoque fica carregando e não abre. Outros relatórios funcionam.",
    categoria: "Sistemas internos",
    prioridade: "alta",
    status: "aberto",
    horasAtras: 7,
    solicitante: "pedro@central.dev",
  },
  {
    titulo: "E-mails com anexo grande não chegam",
    descricao: "Clientes dizem que enviaram propostas, mas os e-mails com anexos acima de 10 MB não chegam.",
    categoria: "E-mail",
    prioridade: "media",
    status: "em_andamento",
    horasAtras: 21,
    solicitante: "ana@central.dev",
    tecnico: "marina@central.dev",
  },
  {
    titulo: "Leitor de código de barras parou na expedição",
    descricao: "O leitor da doca 3 liga, mas não lê nenhuma etiqueta.",
    categoria: "Hardware",
    prioridade: "critica",
    status: "aberto",
    horasAtras: 1.1,
    solicitante: "pedro@central.dev",
  },
  {
    titulo: "Atualizar Adobe Reader nas máquinas do RH",
    descricao: "O Adobe Reader está pedindo atualização em todas as máquinas do RH.",
    categoria: "Software",
    prioridade: "baixa",
    status: "resolvido",
    horasAtras: 60,
    solicitante: "juliana@central.dev",
    tecnico: "bruno@central.dev",
  },
  {
    titulo: "Acesso ao painel de campanhas para agência",
    descricao: "Precisamos liberar acesso de leitura ao painel de campanhas para a agência parceira.",
    categoria: "Acesso e senhas",
    prioridade: "media",
    status: "aguardando",
    horasAtras: 30,
    solicitante: "larissa@central.dev",
    tecnico: "rafael@central.dev",
    conversa: [
      ["rafael@central.dev", "Preciso da aprovação da gestora da área por aqui para liberar acesso externo."],
    ],
  },
  {
    titulo: "Telefone IP sem linha",
    descricao: "O ramal 2045 está sem tom de discagem desde que mudei de mesa.",
    categoria: "Rede e VPN",
    prioridade: "media",
    status: "resolvido",
    horasAtras: 40,
    solicitante: "juliana@central.dev",
    tecnico: "marina@central.dev",
  },
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Defina DATABASE_URL no .env.local");

  const { pathname } = new URL(url);
  const banco = pathname.replace("/", "");
  const servidor = await mysql.createConnection(configDoBanco(url.replace(pathname, "/")));
  await servidor.query(`CREATE DATABASE IF NOT EXISTS \`${banco}\``);
  await servidor.end();

  const conexao = await mysql.createConnection({ ...configDoBanco(url), multipleStatements: true });

  await conexao.query("DROP TABLE IF EXISTS interacoes, chamados, categorias, usuarios");
  await conexao.query(await readFile(path.join(process.cwd(), "db", "schema.sql"), "utf8"));

  const hash = await bcrypt.hash(SENHA_DEMO, 10);
  const idPorEmail = new Map<string, number>();
  for (const u of usuarios) {
    const [r] = await conexao.execute<mysql.ResultSetHeader>(
      "INSERT INTO usuarios (nome, email, senha_hash, papel, setor) VALUES (?, ?, ?, ?, ?)",
      [u.nome, u.email, hash, u.papel, u.setor],
    );
    idPorEmail.set(u.email, r.insertId);
  }

  const idPorCategoria = new Map<string, number>();
  for (const nome of categorias) {
    const [r] = await conexao.execute<mysql.ResultSetHeader>("INSERT INTO categorias (nome) VALUES (?)", [
      nome,
    ]);
    idPorCategoria.set(nome, r.insertId);
  }

  const agora = Date.now();
  for (const m of modelos) {
    const criadoEm = new Date(agora - m.horasAtras * HORA);
    const prazoEm = calcularPrazo(criadoEm, m.prioridade);
    const finalizado = m.status === "resolvido" || m.status === "fechado";
    const resolvidoEm = finalizado ? new Date(Math.min(prazoEm.getTime() - HORA / 2, agora - HORA)) : null;
    const solicitanteId = idPorEmail.get(m.solicitante)!;
    const tecnicoId = m.tecnico ? idPorEmail.get(m.tecnico)! : null;

    const [r] = await conexao.execute<mysql.ResultSetHeader>(
      `INSERT INTO chamados (titulo, descricao, status, prioridade, categoria_id, solicitante_id, tecnico_id,
                             criado_em, atualizado_em, prazo_em, resolvido_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        m.titulo,
        m.descricao,
        m.status,
        m.prioridade,
        idPorCategoria.get(m.categoria)!,
        solicitanteId,
        tecnicoId,
        criadoEm,
        resolvidoEm ?? criadoEm,
        prazoEm,
        resolvidoEm,
      ],
    );

    const linhaDoTempo: [number, string, string, number][] = [
      [solicitanteId, "evento", "abriu o chamado", 0],
    ];
    if (tecnicoId) linhaDoTempo.push([tecnicoId, "evento", "assumiu o chamado", 0.2]);
    (m.conversa ?? []).forEach(([email, texto, interna], i) =>
      linhaDoTempo.push([
        idPorEmail.get(email)!,
        interna ? "nota_interna" : "comentario",
        texto,
        0.3 + i * 0.15,
      ]),
    );
    if (m.status === "aguardando" && tecnicoId) {
      linhaDoTempo.push([tecnicoId, "evento", "mudou o status para Aguardando usuário", 0.7]);
    }
    if (finalizado && tecnicoId) {
      linhaDoTempo.push([tecnicoId, "evento", "mudou o status para Resolvido", 0.95]);
    }

    const duracao = (resolvidoEm?.getTime() ?? agora) - criadoEm.getTime();
    for (const [autor, tipo, texto, fracao] of linhaDoTempo) {
      await conexao.execute(
        "INSERT INTO interacoes (chamado_id, autor_id, tipo, texto, criado_em) VALUES (?, ?, ?, ?, ?)",
        [r.insertId, autor, tipo, texto, new Date(criadoEm.getTime() + duracao * fracao)],
      );
    }
  }

  await conexao.end();
  console.log(`Banco "${banco}" pronto com ${modelos.length} chamados.`);
  console.log(
    `Entre com marina@central.dev (técnica) ou ana@central.dev (solicitante), senha ${SENHA_DEMO}.`,
  );
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
