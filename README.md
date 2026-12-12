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

## Desafio 1: dockerizar a aplicação 🐳

### Requisitos mínimos

- Dockerfile **multi-stage** quando aplicável (build separado do runtime).
- `.dockerignore` presente e razoável (sem `node_modules`, `.git`, `.env`, etc.).
- Imagem final **< 200 MB** (use `docker images` para confirmar).
- **Tag fixa** (não use `latest` em produção).
- **Variáveis de ambiente** para tudo que muda entre dev/prod (porta, URL de banco, etc.).
- **`HEALTHCHECK`** no Dockerfile: instrução que diz ao Docker "esse container está saudável". Exemplo:

  ```dockerfile
  HEALTHCHECK --interval=30s --timeout=3s \
    CMD curl -f http://localhost:3000/ || exit 1
  ```

- **README** com: o que é, como buildar, como rodar, decisões de arquitetura
  (por que escolheu essa base, esse usuário, etc.).

### Critério de "pronto"

- [ ] `docker build` roda sem warnings absurdos.
- [ ] `docker run` sobe e responde na porta configurada.
- [ ] A imagem passa de `docker run` (sem flags esquisitas) a "rodando em outro host": é portável.
- [ ] O `docker history <imagem>` mostra layers coerentes (sem 200 MB jogados numa layer única).
- [ ] O `HEALTHCHECK` reporta `healthy` depois de uns 10 segundos (`docker ps` mostra a coluna STATUS).
