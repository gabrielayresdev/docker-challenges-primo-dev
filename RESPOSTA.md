# Desafio: Dockerizar a aplicação

## Requisitos mínimos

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

## Critério de "pronto"

- [ ] `docker build` roda sem warnings absurdos.
- [ ] `docker run` sobe e responde na porta configurada.
- [ ] A imagem passa de `docker run` (sem flags esquisitas) a "rodando em outro host": é portável.
- [ ] O `docker history <imagem>` mostra layers coerentes (sem 200 MB jogados numa layer única).
- [ ] O `HEALTHCHECK` reporta `healthy` depois de uns 10 segundos (`docker ps` mostra a coluna STATUS).

---

## Resposta

### Sequência de comandos

#### 1. Criar a rede

```bash
docker network create scaffold
```

#### 2. Subir o Postgres

```bash
cd ./database

docker run -d --name scaffold-pg --network scaffold --env-file .env bitnami/postgresql
```

#### 3. Buildar a imagem do backend

```bash
cd ../backend

docker build -t scaffold_backend:1.0 .
```

#### 4. Subir o backend

```bash
docker run -d --name scaffold-back --network scaffold --env-file .env -p 3333:3333 scaffold_backend:1.0
```

#### 5. Rodar as migrations

```bash
docker exec scaffold-back npx --no-install prisma migrate deploy
```

#### 6. Buildar a imagem do frontend

```bash
cd ../frontend

docker build -t scaffold_frontend:1.0 .
```

#### 7. Subir o frontend

```bash
docker run -d --name scaffold-front --network scaffold --env-file .env -p 5173:80 scaffold_frontend:1.0
```
