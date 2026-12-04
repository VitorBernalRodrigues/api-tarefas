# API de Gerenciamento de Tarefas

API REST para gerenciamento de tarefas e produtividade de equipes, feita com Node.js, Express e MongoDB. O login e o cadastro com e-mail e senha usam o [Better Auth](https://www.better-auth.com/).

**Turma:** 6B

**Integrantes:**

- Vitor Hugo Bernal Rodrigues
- Mateus Moreira
- Gustavo Maciel

## Requisitos

- Node.js 22.13 ou superior
- Docker (para subir o MongoDB)

## Como rodar

```bash
git clone https://github.com/VitorBernalRodrigues/api-tarefas.git
cd api-tarefas
npm install
cp .env.example .env
npm run dev
```

O `npm run dev` executa antes o `npm run db:up`, que inicia (ou cria) o container `api-tarefas` com o MongoDB 8 na porta `27017`. A API fica disponível em `http://localhost:3333/api/v1`.

### Variáveis de ambiente (`.env`)

| Variável          | Exemplo                     | Descrição                 |
| ----------------- | --------------------------- | ------------------------- |
| `PORT`            | `3333`                      | Porta da API              |
| `MONGODB_URI`     | `mongodb://localhost:27017` | Endereço do MongoDB       |
| `MONGODB_DB_NAME` | `api_tarefas`               | Nome do banco de dados    |
| `CORS_ORIGIN`     | `http://localhost:5173`     | Origem liberada no CORS   |
| `BETTER_AUTH_SECRET` | texto aleatório (32+ caracteres) | Segredo usado pelo Better Auth para assinar a sessão |
| `BETTER_AUTH_URL` | `http://localhost:3333`     | Endereço público da API   |

Para gerar o segredo: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.

### Scripts

| Script             | Descrição                                        |
| ------------------ | ------------------------------------------------ |
| `npm run dev`      | Sobe o MongoDB e inicia a API com `--watch`      |
| `npm start`        | Inicia a API (o MongoDB já deve estar rodando)   |
| `npm run db:up`    | Inicia ou cria o container do MongoDB            |
| `npm run db:down`  | Para o container                                 |
| `npm run db:logs`  | Mostra os logs do container                      |
| `npm run db:reset` | Remove o container e o volume com os dados       |

## Estrutura

```
src/
├── config/        conexão com o MongoDB e configuração do Better Auth
├── rotas/         definição das rotas
├── controllers/   recebem a requisição e devolvem a resposta
├── services/      validações e regras de negócio
├── models/        acesso ao MongoDB (inserir, buscarTodas, buscarPorId, atualizar, remover)
├── views/         montagem das respostas compostas
├── utils/         erros, validações, formato dos documentos e sessão (exigirSessao)
├── app.js
└── server.js
```

Fluxo de uma requisição: `rotas -> controllers -> services -> models`.

Os ids são `ObjectId` do MongoDB, expostos na API como texto de 24 caracteres (ex.: `"65f1c2a9e4b0a1b2c3d4e5f6"`).

## Regras de negócio

- A tarefa pode estar `Pendente` (padrão), `Em Andamento` ou `Concluída`.
- Para ficar em andamento, a tarefa precisa de um responsável. Em `/iniciar`, se não houver, o usuário logado assume.
- Cada usuário pode ter no máximo 3 tarefas em andamento.
- Quem tem tarefa atrasada (prazo vencido e não concluída) não pode receber novas tarefas.
- A tarefa só pode ser concluída quando não houver subtarefas pendentes.
- Tarefa concluída não aceita subtarefa pendente. É preciso reabrir a tarefa antes.
- Toda subtarefa pertence a uma tarefa existente.
- E-mail de usuário e nome de categoria não podem se repetir.
- Excluir uma tarefa exclui também as subtarefas dela.
- Excluir um usuário ou uma categoria não exclui as tarefas, que apenas ficam sem responsável ou sem categoria.

## Formato das respostas

- Todas as rotas ficam sob o prefixo `/api/v1`.
- Listagens devolvem o envelope `{ "data": [...], "meta": { "total": 0 } }`.
- Erros devolvem `{ "type": "not_found", "message": "Tarefa não encontrado(a)." }`. Tipos: `validation_error` (400), `invalid_json` (400), `unauthorized` (401), `not_found` (404), `route_not_found` (404), `conflict` (409), `business_rule` (422) e `internal_error` (500).
- CORS liberado para a origem definida em `CORS_ORIGIN` (padrão `http://localhost:5173`, o front-end em Vite).

## Autenticação (Better Auth)

O cadastro, o login e a sessão ficam a cargo do Better Auth, montado em `/api/auth/*`. Ele guarda os dados nas coleções `user`, `session` e `account` do mesmo banco MongoDB e mantém a sessão num cookie.

| Método | Rota                       | Descrição                                   |
| ------ | -------------------------- | ------------------------------------------- |
| POST   | `/api/auth/sign-up/email`  | Cadastra e já entra (`name`, `email`, `password`) |
| POST   | `/api/auth/sign-in/email`  | Entra (`email`, `password`)                 |
| GET    | `/api/auth/get-session`    | Devolve a sessão atual ou `null`            |
| POST   | `/api/auth/sign-out`       | Sai e apaga o cookie                        |

```json
{ "name": "Ana Souza", "email": "ana@exemplo.com", "password": "segredo123" }
```

A senha precisa ter no mínimo 8 caracteres. Os erros do Better Auth vêm como `{ "code": "INVALID_EMAIL_OR_PASSWORD", "message": "..." }`.

Cada conta do Better Auth é ligada, pelo e-mail, a um registro da coleção `usuarios` (criado no primeiro acesso, se ainda não existir). É esse id que vira o responsável quando o usuário inicia uma tarefa sem responsável.

**Todas as rotas de `/api/v1` (exceto `GET /api/v1`) exigem login.** Sem o cookie de sessão a resposta é `401 { "type": "unauthorized", "message": "Faça login para continuar." }`. Quem chama de outra origem (o front em Vite) precisa enviar `credentials: 'include'` no `fetch`; o CORS da API já responde com `Access-Control-Allow-Credentials: true`.

## Rotas

Os caminhos abaixo são relativos a `/api/v1` e exigem login.

### Usuários

| Método | Rota                      | Descrição                  |
| ------ | ------------------------- | -------------------------- |
| GET    | `/usuarios`               | Lista os usuários          |
| GET    | `/usuarios/:id`           | Busca um usuário           |
| POST   | `/usuarios`               | Cria um usuário            |
| PUT    | `/usuarios/:id`           | Atualiza um usuário        |
| DELETE | `/usuarios/:id`           | Remove um usuário          |
| GET    | `/usuarios/:id/historico` | Histórico de produtividade |

```json
{ "nome": "Ana Souza", "email": "ana@exemplo.com" }
```

### Categorias

| Método | Rota              | Descrição             |
| ------ | ----------------- | --------------------- |
| GET    | `/categorias`     | Lista as categorias   |
| GET    | `/categorias/:id` | Busca uma categoria   |
| POST   | `/categorias`     | Cria uma categoria    |
| PUT    | `/categorias/:id` | Atualiza uma categoria |
| DELETE | `/categorias/:id` | Remove uma categoria  |

```json
{ "nome": "Backend", "descricao": "Serviços e APIs" }
```

### Tarefas

| Método | Rota                    | Descrição                          |
| ------ | ----------------------- | ---------------------------------- |
| GET    | `/tarefas`              | Lista as tarefas                   |
| GET    | `/tarefas/:id`          | Busca uma tarefa com as subtarefas |
| POST   | `/tarefas`              | Cria uma tarefa                    |
| PUT    | `/tarefas/:id`          | Atualiza uma tarefa                |
| DELETE | `/tarefas/:id`          | Remove uma tarefa                  |
| PATCH  | `/tarefas/:id/atribuir` | Define o responsável               |
| PATCH  | `/tarefas/:id/iniciar`  | Inicia a tarefa (sem responsável, o usuário logado vira o responsável) |
| PATCH  | `/tarefas/:id/concluir` | Conclui a tarefa                   |

Filtros da listagem: `status`, `usuario_id`, `categoria_id` e `atrasadas=true`.

```json
{
  "titulo": "Criar tela de login",
  "descricao": "Formulário com e-mail e senha",
  "status": "Pendente",
  "prazo": "2026-12-15",
  "usuario_id": "65f1c2a9e4b0a1b2c3d4e5f6",
  "categoria_id": "65f1c2a9e4b0a1b2c3d4e5f7"
}
```

### Subtarefas

| Método | Rota                       | Descrição               |
| ------ | -------------------------- | ----------------------- |
| GET    | `/subtarefas`              | Lista as subtarefas     |
| GET    | `/subtarefas/:id`          | Busca uma subtarefa     |
| POST   | `/subtarefas`              | Cria uma subtarefa      |
| PUT    | `/subtarefas/:id`          | Atualiza uma subtarefa  |
| PATCH  | `/subtarefas/:id/concluir` | Conclui a subtarefa     |
| DELETE | `/subtarefas/:id`          | Remove uma subtarefa    |

Filtro da listagem: `tarefa_id`.

```json
{ "tarefa_id": "65f1c2a9e4b0a1b2c3d4e5f8", "titulo": "Validar formato do e-mail", "concluida": false }
```
