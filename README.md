# Central de Chamados

Sistema de help desk para equipe de TI. O usuário abre um chamado, a TI vê tudo numa fila ordenada por urgência e acompanha o prazo de atendimento de cada um.

**Demo:** https://chamados-central.vercel.app

![Fila de chamados](docs/fila.png)

## O que dá pra fazer

- Entrar como técnico ou como solicitante (cada um vê coisas diferentes)
- Abrir chamado escolhendo categoria e prioridade
- Fila com filtros, busca e uma aba só para os atrasados
- Prazo (SLA) calculado pela prioridade: crítica 4h, alta 8h, média 24h e baixa 72h
- Assumir, encaminhar para outro técnico, mudar status e prioridade
- Comentários e notas internas, que o solicitante não vê
- Histórico de tudo que aconteceu no chamado

Para testar a demo: `marina@central.dev` (técnica) ou `ana@central.dev` (solicitante), senha `demo1234`.

## Tecnologias

Next.js 16, TypeScript, MySQL, Tailwind CSS, Zod, JWT (jose) e bcrypt. Hospedado na Vercel, com o banco no TiDB Cloud.

## Como rodar

Precisa de Node 20+ e MySQL 8. Tem um `docker-compose.yml` se quiser subir o banco pelo Docker.

```bash
npm install
docker compose up -d
copy .env.example .env.local
npm run db:seed
npm run dev
```

No `.env.local`, usando o Docker do projeto:

```
DATABASE_URL=mysql://dev:dev123@localhost:3306/central_chamados
SESSION_SECRET=qualquer-texto-aleatorio-com-pelo-menos-32-caracteres
DATABASE_SSL=false
```

O `db:seed` apaga e recria as tabelas com dados de exemplo.

## Estrutura

- `app/` telas e Server Actions
- `lib/dados.ts` consultas ao banco e controle de permissão
- `lib/regras.ts` status, prioridades e cálculo do SLA
- `db/schema.sql` tabelas
- `scripts/seed.ts` dados de exemplo
