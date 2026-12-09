import {
  avaliarSla,
  formatarDuracao,
  ROTULO_PRIORIDADE,
  ROTULO_STATUS,
  type Prioridade,
  type Status,
} from "@/lib/regras";

const COR_PRIORIDADE: Record<Prioridade, string> = {
  critica: "bg-critica text-white",
  alta: "bg-alta text-white",
  media: "bg-media/12 text-media",
  baixa: "bg-baixa/12 text-baixa",
};

export function SeloPrioridade({ prioridade }: { prioridade: Prioridade }) {
  return (
    <span
      className={`inline-flex rounded px-2 py-0.5 text-xs font-bold whitespace-nowrap ${COR_PRIORIDADE[prioridade]}`}
    >
      {ROTULO_PRIORIDADE[prioridade]}
    </span>
  );
}

const MARCADOR_STATUS: Record<Status, string> = {
  aberto: "border-tinta bg-transparent",
  em_andamento: "border-marca bg-marca",
  aguardando: "border-alerta bg-alerta",
  resolvido: "border-ok bg-ok",
  fechado: "border-baixa bg-baixa",
};

export function SeloStatus({ status }: { status: Status }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
      <span className={`size-2.5 rounded-full border-2 ${MARCADOR_STATUS[status]}`} aria-hidden />
      {ROTULO_STATUS[status]}
    </span>
  );
}

const ESTILO_SLA = {
  no_prazo: { barra: "bg-ok", texto: "text-apagado" },
  atencao: { barra: "bg-alerta", texto: "text-alerta font-semibold" },
  atrasado: { barra: "bg-estouro", texto: "text-estouro font-semibold" },
  cumprido: { barra: "bg-ok/50", texto: "text-ok" },
  violado: { barra: "bg-estouro/50", texto: "text-estouro" },
};

export function BarraSla({
  criadoEm,
  prazoEm,
  resolvidoEm,
  agora,
}: {
  criadoEm: Date;
  prazoEm: Date;
  resolvidoEm: Date | null;
  agora: Date;
}) {
  const sla = avaliarSla({ criadoEm, prazoEm, resolvidoEm }, agora);
  const estilo = ESTILO_SLA[sla.situacao];
  const descricao = {
    no_prazo: `${formatarDuracao(sla.restanteMs)} restantes`,
    atencao: `${formatarDuracao(sla.restanteMs)} restantes`,
    atrasado: `Atrasado há ${formatarDuracao(sla.restanteMs)}`,
    cumprido: "Resolvido no prazo",
    violado: "Resolvido fora do prazo",
  }[sla.situacao];

  return (
    <div className="min-w-36">
      <div
        className="h-1.5 overflow-hidden rounded-full bg-linha"
        role="meter"
        aria-label="Tempo de SLA consumido"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(sla.consumido * 100)}
      >
        <div className={`h-full rounded-full ${estilo.barra}`} style={{ width: `${sla.consumido * 100}%` }} />
      </div>
      <p className={`mt-1 text-xs ${estilo.texto}`}>{descricao}</p>
    </div>
  );
}
