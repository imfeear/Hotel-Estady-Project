# JALA Hotéis

Aplicação web de reserva e gerenciamento de hotéis. O projeto reúne um frontend
Angular, uma API REST em NestJS e um banco de dados MongoDB, com todo o ambiente
orquestrado por Docker Compose.

## Funcionalidades

- Cadastro e autenticação de usuários com JWT.
- Busca e visualização de hotéis e quartos.
- Criação, cancelamento e histórico de reservas.
- Aplicação de promoções e descontos.
- Fluxo administrativo para hotéis, check-in e check-out.
- Persistência dos dados em MongoDB.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | Angular 22, TypeScript, RxJS, NgRx Signals e Nginx |
| Backend | NestJS 11, TypeScript, Mongoose, Passport e JWT |
| Banco de dados | MongoDB 8.0.4 |
| Infraestrutura | Docker e Docker Compose |

## Arquitetura

```text
Navegador
   │
   ▼ :4200
Frontend (Nginx + Angular)
   │ /api
   ▼ :3000
Backend (NestJS)
   │
   ▼ :27017
MongoDB
```

O Nginx entrega a aplicação Angular e encaminha as requisições iniciadas por
`/api` para o backend. Backend e banco comunicam-se pela rede interna criada
pelo Compose.

## Pré-requisitos

- Docker Engine com Docker Compose v2.
- Portas `3000`, `4200` e `27017` disponíveis.

Não é necessário instalar Node.js ou MongoDB na máquina para executar o projeto
com Docker.

## Configuração

Crie os arquivos de ambiente a partir dos exemplos:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Antes de iniciar, substitua `JWT_SECRET` e `REFRESH_TOKEN_SECRET` em
`backend/.env` por chaves longas, aleatórias e diferentes. Os arquivos `.env`
reais são ignorados pelo Git e não devem ser versionados.

### Variáveis do backend

| Variável | Descrição |
| --- | --- |
| `PORT` | Porta interna da API NestJS. |
| `MONGO_INITDB_ROOT_USERNAME` | Usuário inicial do MongoDB. |
| `MONGO_INITDB_ROOT_PASSWORD` | Senha inicial do MongoDB. |
| `MONGO_INITDB_DATABASE` | Nome do banco da aplicação. |
| `MONGO_URI` | URI utilizada pelo Mongoose para acessar o banco. |
| `JWT_SECRET` | Chave usada para assinar tokens JWT. |
| `JWT_EXPIRATION` | Validade do access token (padrão: `15m`). |
| `REFRESH_TOKEN_SECRET` | Chave exclusiva usada para assinar refresh tokens. |
| `REFRESH_TOKEN_EXPIRATION` | Validade do refresh token (padrão: `7d`). |
| `SALT_ROUNDS` | Custo utilizado pelo bcrypt para senhas. |

Se alterar usuário, senha ou banco, atualize também os mesmos valores dentro de
`MONGO_URI`.

### Variáveis do frontend

| Variável | Descrição |
| --- | --- |
| `PORT` | Porta interna em que o Nginx escuta. |
| `API_PREFIX` | Prefixo encaminhado pelo Nginx para o backend. |

## Executando com Docker

Construa as imagens e inicie os serviços:

```bash
docker compose up --build -d
```

Confira o estado dos containers:

```bash
docker compose ps
```

Quando os serviços estiverem saudáveis, acesse:

| Serviço | Endereço |
| --- | --- |
| Frontend | http://localhost:4200 |
| Backend | http://localhost:3000 |
| Swagger / OpenAPI | http://localhost:3000/api/docs ou http://localhost:4200/api/docs |
| MongoDB | `mongodb://localhost:27017` |

Para acompanhar os logs:

```bash
docker compose logs -f
```

Na primeira inicialização, o MongoDB carrega automaticamente seis hotéis com
quartos, duas promoções e uma conta de demonstração:

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Usuário | `demo@jalahoteis.com` | `demo123` |
| Administrador | `admin@jalahoteis.com` | `admin123` |

O usuário administrador é criado pelo backend. As credenciais são destinadas
somente ao ambiente local e devem ser alteradas antes de qualquer publicação.

Para encerrar os serviços sem apagar os dados:

```bash
docker compose down
```

O MongoDB usa o diretório local `database/data` como bind mount. Assim, os dados
persistem nesse diretório após `docker compose down`. O conteúdo gerado pelo
banco é ignorado pelo Git; apenas o script reproduzível em
`database/init/01-seed.js` é versionado.

O seed é executado somente quando `database/data` está vazio. Para reinicializar
o ambiente, encerre os containers, apague o conteúdo desse diretório e suba os
serviços novamente:

```bash
docker compose down
sudo rm -rf database/data/*
docker compose up --build -d
```

## Endpoints principais

Chamadas feitas pelo frontend usam o prefixo `/api`. Ao acessar o backend
diretamente pela porta 3000, omita esse prefixo.

| Método | Rota | Descrição | Autenticação |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Cadastra um usuário. | Não |
| `POST` | `/auth/login` | Autentica, retorna access token e define refresh cookie HttpOnly. | Não |
| `POST` | `/auth/refresh` | Renova a sessão por cookie. | Cookie |
| `POST` | `/auth/logout` | Revoga a sessão. | Cookie |
| `GET` | `/hotels` | Lista os hotéis. | Não |
| `GET` | `/hotels/:id` | Consulta um hotel. | Não |
| `POST` | `/hotels` | Cadastra um hotel. | Admin |
| `PUT` | `/hotels/:id` | Atualiza um hotel. | Admin |
| `DELETE` | `/hotels/:id` | Remove um hotel. | Admin |
| `POST` | `/reservations` | Cria uma reserva. | JWT |
| `GET` | `/reservations/history` | Retorna o histórico do usuário. | JWT |
| `PATCH` | `/reservations/:id/cancel` | Cancela uma reserva. | JWT |
| `PATCH` | `/reservations/admin/process-code` | Processa check-in ou check-out. | Admin |
| `GET` | `/reservations/admin/all` | Lista todas as reservas. | Admin |
| `PATCH` | `/reservations/admin/:id/status` | Atualiza status controlado. | Admin |
| `DELETE` | `/reservations/admin/:id` | Exclui uma reserva. | Admin |
| `POST` | `/promotions` | Cadastra uma promoção. | Admin |
| `GET` | `/promotions/test-discount` | Simula um desconto. | Não |

Para rotas protegidas, envie o token no cabeçalho:

```http
Authorization: Bearer <token>
```

## Desenvolvimento sem Docker

Instale as dependências de cada aplicação:

```bash
cd backend && npm ci
cd ../frontend && npm ci
```

Ao executar o backend diretamente na máquina, altere temporariamente o host de
`MONGO_URI` de `database` para `localhost` e mantenha um MongoDB disponível.

Backend em modo de desenvolvimento:

```bash
cd backend
npm run start:dev
```

Frontend em modo de desenvolvimento:

```bash
cd frontend
npm start
```

Nesse modo, o servidor de desenvolvimento do Angular não utiliza a configuração
do Nginx. Para chamadas à API funcionarem sem Docker, configure um proxy do
Angular que encaminhe `/api` para `http://localhost:3000`.

## Build e testes

```bash
# Backend
cd backend
npm run build
npm test -- --runInBand
npm run test:e2e

# Frontend
cd ../frontend
npm run build
npm test -- --watch=false
```

## Busca, disponibilidade e cancelamento

A busca de hotéis aceita os parâmetros opcionais city (ou location), category,
minPrice, maxPrice, guests, checkIn e checkOut. As duas datas devem ser enviadas
juntas e checkOut deve ser posterior a checkIn. Quando há período, quartos
presentes em reservas confirmadas sobrepostas são retirados da disponibilidade;
a capacidade disponível é somada entre os quartos.

Quartos são subdocumentos de Hotel e constituem a única fonte de verdade. Os
tipos aceitos são standard, luxury, suite, family e executive.

Somente reservas confirmed podem ser canceladas, pelo próprio usuário, quando
faltam mais de três dias corridos para o check-in. A API é a fonte definitiva
dessa regra e retorna HTTP 400 quando o prazo ou o estado não permitem cancelar.

## Segurança, erros e observabilidade

Rotas administrativas usam JWT mais RolesGuard; ausência de autenticação retorna
401 e falta de papel administrativo retorna 403. O access token é mantido pelo
estado reativo do Angular, e o refresh token fica em cookie HttpOnly. E-mails são
normalizados com trim e minúsculas no cadastro e no login.

Cada resposta inclui x-request-id. O middleware registra apenas método, rota,
status, duração e identificador, sem corpo, cookies ou tokens. A interface
centraliza mensagens globais de conexão e respostas 403, 404, 409 e 500.

Para normalizar um banco antigo, primeiro faça backup e execute o script
database/migrations/normalize-user-emails.js com mongosh e a MONGO_URI correta.
A migração interrompe a operação se encontrar e-mails que colidiriam após a
normalização.

## Swagger e Postman

A documentação interativa fica disponível em /api/docs tanto diretamente no
backend (http://localhost:3000/api/docs) quanto pelo proxy do frontend
(http://localhost:4200/api/docs).

Importe postman/JALA_Hoteis.postman_collection.json no Postman. A coleção possui
variáveis para URL, token e IDs, salva o access token após o login e inclui
fluxos de sucesso e de erros 400, 401, 403, 404 e 409. Execute primeiro a pasta
Auth, depois Hotéis, Reservas e Promoções. O cenário de conflito deve ser rodado
logo após a primeira criação de reserva com o mesmo quarto e período sobreposto.

## Estrutura do repositório

```text
.
├── backend/          # API NestJS e configuração do backend
├── database/
│   ├── data/         # Dados persistidos localmente pelo MongoDB
│   └── init/         # Seed executado na primeira inicialização
├── frontend/         # Aplicação Angular e configuração do Nginx
├── postman/          # Coleção reproduzível da API
├── PENDENCIAS_PROGRAMACAO_5.md # Auditoria e checklist
├── compose.yaml      # Orquestração dos três serviços
└── README.md
```

## Observação sobre o MongoDB

A imagem está fixada em `mongo:8.0.4` por compatibilidade com hosts que usam
kernel Linux entre 6.19 e 7.0.13. Ao atualizar o kernel para uma versão corrigida,
avalie a atualização da imagem e valide novamente a aplicação.
