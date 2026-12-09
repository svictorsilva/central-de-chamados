# Central de Chamados

Help desk para equipes de TI. Quem tem um problema abre o chamado, a equipe vê a fila em ordem de
urgência, assume, conversa com o solicitante e acompanha o prazo (SLA) de cada atendimento.

![Fila de chamados](docs/fila.png)

## Funcionalidades

- Login com dois perfis: **técnico** (vê e atende toda a fila) e **solicitante** (abre e acompanha os seus)
- Fila ordenada por prioridade e prazo, com visões (ativos, atrasados, sem atendimento…), busca e filtros
- SLA por prioridade (Crítica 4 h, Alta 8 h, Média 24 h, Baixa 72 h) com barra de prazo consumido
- Histórico completo: comentários, notas internas (só a TI vê) e registro automático de cada mudança
- Assumir, encaminhar, mudar status e prioridade; o solicitante confirma a solução ou reabre o chamado
- Layout responsivo (tabela no computador, cartões no celular)

## Tecnologias

Next.js 16 (App Router, Server Actions, Cache Components) · TypeScript · MySQL (mysql2) · Tailwind CSS 4 ·
Zod · JWT em cookie httpOnly (jose) · bcrypt

## Rodando no computador

Pré-requisitos: Node.js 20+ e um MySQL 8 (instalado ou pelo Docker).

```bash
npm install
docker compose up -d          # opcional: sobe o MySQL em um container
cp .env.example .env.local    # no Windows: copy .env.example .env.local
```

Edite o `.env.local` (com o Docker do projeto: `mysql://dev:dev123@localhost:3306/central_chamados`) e rode:

```bash
npm run db:seed   # cria as tabelas e os dados de demonstração
npm run dev
```

Abra http://localhost:3000 e entre com `marina@central.dev` (técnica) ou `ana@central.dev` (solicitante).
Senha: `demo1234`.

## Variáveis de ambiente

| Nome             | Para que serve                                                   |
| ---------------- | ---------------------------------------------------------------- |
| `DATABASE_URL`   | Endereço do MySQL: `mysql://usuario:senha@host:porta/banco`      |
| `SESSION_SECRET` | Chave para assinar a sessão (mínimo de 32 caracteres aleatórios) |
| `DATABASE_SSL`   | `true` para bancos na nuvem que exigem conexão segura            |

## Publicando

A Vercel hospeda o Next.js. O banco precisa ficar num MySQL na nuvem; cadastre as três variáveis acima
no painel da Vercel e rode `npm run db:seed` uma vez apontando para esse banco.
O passo a passo completo está na documentação do projeto (arquivo Word).

## Estrutura

```
app/
  acoes.ts                 Server Actions (login, abrir, comentar, alterar)
  login/                   Tela de entrada
  (painel)/                Área logada: fila, novo chamado e detalhe
components/selos.tsx       Selos de prioridade/status e barra de SLA
lib/
  dados.ts                 Acesso ao banco e regras de permissão
  regras.ts                Status, prioridades e cálculo de SLA
  sessao.ts                Sessão em cookie assinado
db/schema.sql              Tabelas
scripts/seed.ts            Dados de demonstração
proxy.ts                   Redireciona quem não está logado
```
