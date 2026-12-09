export const STATUS = ["aberto", "em_andamento", "aguardando", "resolvido", "fechado"] as const;
export const PRIORIDADES = ["critica", "alta", "media", "baixa"] as const;

export type Status = (typeof STATUS)[number];
export type Prioridade = (typeof PRIORIDADES)[number];
export type Papel = "solicitante" | "tecnico";

export const STATUS_ATIVOS: Status[] = ["aberto", "em_andamento", "aguardando"];

export const ROTULO_STATUS: Record<Status, string> = {
  aberto: "Aberto",
  em_andamento: "Em andamento",
  aguardando: "Aguardando usuário",
  resolvido: "Resolvido",
  fechado: "Fechado",
};

export const ROTULO_PRIORIDADE: Record<Prioridade, string> = {
  critica: "Crítica",
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

export const HORAS_SLA: Record<Prioridade, number> = {
  critica: 4,
  alta: 8,
  media: 24,
  baixa: 72,
};

const HORA_MS = 60 * 60 * 1000;

export function calcularPrazo(criadoEm: Date, prioridade: Prioridade): Date {
  return new Date(criadoEm.getTime() + HORAS_SLA[prioridade] * HORA_MS);
}

export type SituacaoSla = "no_prazo" | "atencao" | "atrasado" | "cumprido" | "violado";

export type Sla = {
  situacao: SituacaoSla;
  consumido: number;
  restanteMs: number;
};

export function avaliarSla(
  chamado: { criadoEm: Date; prazoEm: Date; resolvidoEm: Date | null },
  agora: Date = new Date(),
): Sla {
  const inicio = chamado.criadoEm.getTime();
  const prazo = chamado.prazoEm.getTime();
  const fim = chamado.resolvidoEm?.getTime() ?? agora.getTime();
  const total = Math.max(prazo - inicio, 1);
  const consumido = Math.min(Math.max((fim - inicio) / total, 0), 1);
  const restanteMs = prazo - fim;

  if (chamado.resolvidoEm) {
    return { situacao: restanteMs >= 0 ? "cumprido" : "violado", consumido, restanteMs };
  }
  if (restanteMs < 0) return { situacao: "atrasado", consumido: 1, restanteMs };
  if (consumido >= 0.75) return { situacao: "atencao", consumido, restanteMs };
  return { situacao: "no_prazo", consumido, restanteMs };
}

export function formatarDuracao(ms: number): string {
  const minutos = Math.round(Math.abs(ms) / 60000);
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 48) {
    const resto = minutos % 60;
    return resto ? `${horas} h ${resto} min` : `${horas} h`;
  }
  return `${Math.floor(horas / 24)} dias`;
}

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

export function formatarData(data: Date): string {
  return formatoData.format(data).replace(".", "");
}
