# Tasks: React + Node + Prisma + Postgres

Projeto base para praticar **Docker**. É uma lista de tarefas simples:

```
┌────────────┐   HTTP    ┌────────────────┐  Prisma  ┌────────────┐
│  frontend  │ ────────▶ │    backend     │ ───────▶ │  Postgres  │
│ React/Vite │  :5173    │ Node + Express │  :3333   │   :5432    │
└────────────┘           └────────────────┘          └────────────┘
```

## Estrutura

```
.
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # modelo do banco (Task)
│   │   └── migrations/          # migrations SQL geradas pelo Prisma
│   ├── src/
│   │   ├── prisma.js            # instância do PrismaClient
│   │   └── server.js            # API Express
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api.js               # chamadas HTTP para o backend
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    └── package.json
```

### Endpoints da API

| Método | Rota             | Descrição                         |
|--------|------------------|-----------------------------------|
| GET    | `/health`        | Status da API e do banco          |
| GET    | `/api/tasks`     | Lista as tarefas                  |
| POST   | `/api/tasks`     | Cria uma tarefa `{ "title": "" }` |
| PATCH  | `/api/tasks/:id` | Marca/desmarca `{ "done": true }` |
| DELETE | `/api/tasks/:id` | Remove uma tarefa                 |

---

## Rodando localmente (sem Docker para a aplicação)

### Pré-requisitos

- Node.js 20 ou superior (`node -v`)
- Um Postgres rodando. Se você não tiver um instalado, suba um com Docker
  (é só o banco; a aplicação continua rodando na sua máquina):

```bash
docker run -d --name tasks-db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=app \
  -p 5432:5432 \
  postgres:17-alpine
```

> Se a porta 5432 já estiver em uso, troque por `-p 5433:5432` e ajuste a
> porta no `DATABASE_URL` do passo 1.

### 1. Backend

```bash
cd backend
cp .env.example .env        # ajuste o DATABASE_URL se precisar
npm install                 # também roda o "prisma generate"
npx prisma migrate deploy   # cria as tabelas no banco
npm run dev                 # sobe a API em http://localhost:3333
```

Teste: `curl http://localhost:3333/health` deve retornar
`{"status":"ok","database":"up"}`.

### 2. Frontend (em outro terminal)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                 # sobe em http://localhost:5173
```

Abra http://localhost:5173 e crie algumas tarefas.

### Comandos úteis do Prisma

```bash
npx prisma studio                     # interface web para ver os dados
npx prisma migrate dev --name <nome>  # cria uma migration após editar o schema
npx prisma generate                   # regenera o client
```

> `migrate dev` é para desenvolvimento (cria migrations).
> `migrate deploy` só aplica as migrations existentes; é o que você usa em
> produção ou dentro de um container.

---

## Build de produção (local)

Esses são os mesmos passos que você vai traduzir para os Dockerfiles.

### Backend

O backend é JavaScript puro, então não tem etapa de compilação: o "build" é
instalar as dependências, gerar o Prisma Client e aplicar as migrations.

```bash
cd backend
npm ci                      # instala exatamente o que está no package-lock.json
npx prisma generate         # gera o Prisma Client
npx prisma migrate deploy   # aplica as migrations no banco
```

Para subir, `npm start` **não** lê o arquivo `.env` (só o `npm run dev` lê).
Em produção as variáveis vêm do ambiente, que é o que o Docker faz com `ENV`,
`-e` ou `environment:` no compose. Para simular isso localmente:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/app?schema=public" \
PORT=3333 \
npm start
```

### Frontend

O Vite compila o React para HTML, CSS e JS estáticos na pasta `dist/`.
A `VITE_API_URL` é **embutida no bundle nesse momento**: se mudar a URL da API,
você precisa buildar de novo.

```bash
cd frontend
npm ci
VITE_API_URL=http://localhost:3333 npm run build   # gera a pasta dist/
npm run preview                                    # serve o dist/ em http://localhost:4173
```

> O `npm run preview` serve apenas para conferir o build. Em produção, o `dist/`
> é servido por um servidor de arquivos estáticos, como o nginx.

---

## Seu desafio: dockerizar 🐳

O objetivo é você mesmo escrever os arquivos. Uma sugestão de ordem:

1. **`backend/Dockerfile`**
2. **`frontend/Dockerfile`**
3. **`docker-compose.yml`** na raiz, com os serviços `db`, `backend` e `frontend`
4. **`.dockerignore`** em cada pasta

### Dicas (sem entregar a resposta)

**Backend**
- O Prisma gera código no `npm install` / `prisma generate`. Pense em *quando*
  isso precisa rodar dentro do build e se a pasta `prisma/` já foi copiada nesse momento.
- Imagens `alpine` usam musl em vez de glibc. Se aparecer erro de "query engine",
  confira se o `prisma generate` rodou **dentro** do container (e não veio
  um `node_modules` da sua máquina).
- As migrations precisam rodar antes da API subir: `npx prisma migrate deploy`.
  Onde colocar isso: no `CMD`, num script de entrypoint ou num serviço separado do compose?
- A API já escuta em `0.0.0.0` (necessário dentro de container).
- Copie `package*.json` e rode `npm ci` **antes** de copiar o resto do código,
  para aproveitar o cache de camadas.

**Frontend**
- Em produção, o `npm run build` gera arquivos estáticos em `dist/`.
  Um **multi-stage build** (Node para buildar, `nginx` para servir) deixa a imagem bem menor.
- `VITE_API_URL` é lido em **tempo de build**, não em runtime. Pesquise sobre `ARG` no Dockerfile.
- Lembre: quem chama a API é o **navegador**, não o container do frontend.
  Então a URL precisa ser acessível da sua máquina (ex.: `http://localhost:3333`).

**Compose**
- Dentro da rede do compose, o host do banco é o **nome do serviço**
  (`db`), não `localhost`: `postgresql://postgres:postgres@db:5432/app`.
- Use um **volume** para o Postgres não perder os dados.
- `depends_on` com `condition: service_healthy` + um `healthcheck` com
  `pg_isready` evita a API subir antes do banco estar pronto.
- O endpoint `/health` da API serve para o `HEALTHCHECK` do backend.

**`.dockerignore`**
- No mínimo: `node_modules`, `dist`, `.env`.

### Checklist de "pronto"

- [ ] `docker compose up --build` sobe tudo com um comando
- [ ] http://localhost:5173 (ou a porta que você escolher) mostra a aplicação
- [ ] As tarefas continuam lá depois de `docker compose down` + `up`
- [ ] `docker images` mostra imagens pequenas (compare alpine vs. slim, single vs. multi-stage)
