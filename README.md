# Job Application Tracker

[![CI](https://github.com/Wkarus/job-application-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Wkarus/job-application-tracker/actions/workflows/ci.yml)

API REST com tela web simples para organizar candidaturas a vagas de emprego: cada pessoa cria uma conta, cadastra as vagas em que se candidatou e acompanha o andamento (enviada, entrevista, recusada, oferta). Os dados de cada usuário ficam isolados dos demais.

> **EN:** REST API with a simple web UI to track job applications, built with Java 21 and Spring Boot 4. It has user registration and login (BCrypt + HTTP Basic), per-owner authorization (users only see their own data), automated tests, CI on GitHub Actions, and a live deployment (Render + Neon PostgreSQL).

## Demo online

**https://job-application-tracker-6vyf.onrender.com**

- A página inicial tem **cadastro e login**: crie uma conta de teste (senha com pelo menos 8 caracteres) e cadastre suas candidaturas, sem precisar de comandos. As rotas da API (como `/candidaturas`) respondem **401** para quem não está autenticado, e isso é esperado.
- Para conferir que o app está no ar, abra o [health check](https://job-application-tracker-6vyf.onrender.com/actuator/health), que deve mostrar `"status": "UP"`.
- **Plano gratuito:** o Render coloca o app para dormir após 15 minutos sem uso, e o banco (Neon) também suspende. A primeira visita depois disso pode levar **1 a 2 minutos** para responder. Depois fica rápido.

![Health check em produção](docs/images/health-prod.png)

![Deploy no Render](docs/images/render-live.png)

## Funcionalidades

- Tela web (HTML, CSS e JavaScript puros) com cadastro, login e lista de candidaturas
- Cadastro de usuário e login
- Criar, listar, buscar por id, atualizar e apagar candidaturas
- Filtrar candidaturas por status: `ENVIADA`, `ENTREVISTA`, `RECUSADA`, `OFERTA`
- Validação dos dados (empresa e vaga são obrigatórias)
- **Cada usuário só acessa as próprias candidaturas**
- Health check para monitoramento (`/actuator/health`)

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Linguagem | Java 21 |
| Framework | Spring Boot 4 (Web, Data JPA, Validation, Security, Actuator) |
| Banco | PostgreSQL 17 (local, via Docker Compose) e PostgreSQL no Neon (produção) |
| Testes | JUnit, MockMvc, Spring Security Test, H2 em memória |
| Front-end | HTML, CSS e JavaScript puros (`fetch`), servidos pelo próprio Spring Boot |
| Build | Maven |
| CI | GitHub Actions |
| Deploy | Docker (build em duas etapas), Render e Neon |

## Como rodar localmente

Pré-requisitos: Java 21 e Docker Desktop.

```bash
# 1. Sobe o PostgreSQL local (porta 5432)
docker compose up -d

# 2. Sobe a aplicação
./mvnw spring-boot:run        # no Windows: mvnw.cmd spring-boot:run
```

A aplicação fica em `http://localhost:8080`: abra esse endereço no navegador para usar a tela web. A API responde nos mesmos endereços (veja a seção de endpoints).

> **Dica:** se você tiver outro PostgreSQL instalado na máquina usando a porta 5432, ele pode responder no lugar do contêiner e causar erro de autenticação. Pare esse serviço ou mude a porta do contêiner.

Para rodar os testes: `./mvnw test`

## Autenticação e autorização

A API usa **HTTP Basic**: cada requisição envia e-mail e senha no cabeçalho `Authorization`.

**1. Criar uma conta** (única rota pública, além do health check):

```bash
curl -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"voce@exemplo.com","senha":"uma-senha-forte"}'
```

Respostas: `201` (criado), `409` (e-mail já cadastrado) ou `400` (e-mail inválido ou senha com menos de 8 caracteres).

**2. Usar a API autenticado** (`-u` envia o e-mail e a senha):

```bash
# criar uma candidatura
curl -u voce@exemplo.com:uma-senha-forte -X POST http://localhost:8080/candidaturas \
  -H "Content-Type: application/json" \
  -d '{"empresa":"Empresa X","vaga":"Desenvolvedor Java Júnior","link":"https://exemplo.com/vaga"}'

# listar as suas candidaturas, filtrando por status
curl -u voce@exemplo.com:uma-senha-forte "http://localhost:8080/candidaturas?status=ENVIADA"
```

**Autorização por dono:** toda busca no banco filtra pelo e-mail de quem está logado. Se um usuário tenta acessar o id de uma candidatura de outra pessoa, a resposta é **404** (e não 403), para não revelar que aquele id existe.

![Usuário B não acessa dados do usuário A](docs/images/autorizacao.png)

## Endpoints

| Método | Caminho | O que faz | Exige login |
|---|---|---|---|
| POST | `/auth/register` | Cria uma conta | Não |
| GET | `/actuator/health` | Estado da aplicação | Não |
| POST | `/candidaturas` | Cria uma candidatura | Sim |
| GET | `/candidaturas` | Lista as suas candidaturas (`?status=` opcional) | Sim |
| GET | `/candidaturas/{id}` | Busca uma candidatura (404 se não for sua) | Sim |
| PUT | `/candidaturas/{id}` | Atualiza uma candidatura | Sim |
| DELETE | `/candidaturas/{id}` | Apaga uma candidatura | Sim |

![API respondendo em produção](docs/images/api-producao.png)

## Decisões de projeto

- **Senhas com BCrypt.** Nunca ficam guardadas em texto puro. O BCrypt aplica um *salt* aleatório, então a mesma senha gera hashes diferentes para cada usuário, e um vazamento do banco não entrega as senhas.

  ![Hashes BCrypt no banco](docs/images/senha-hash.png)

- **HTTP Basic com HTTPS.** Basic envia as credenciais em Base64, o que não é criptografia. Por isso só é aceitável com HTTPS, que o Render fornece em produção. Numa evolução do projeto, o próximo passo seria trocar por tokens (JWT) ou sessão.
- **CSRF desativado.** É uma API sem sessão nem cookies de login (cada requisição se autentica sozinha), então o ataque de CSRF não se aplica.
- **Autorização por dono (proteção contra IDOR).** O controle não é só "estar logado": todas as consultas usam métodos como `findByIdAndUsuarioEmail`. O dono vem da autenticação (`Authentication`), nunca do corpo da requisição. Ao criar, o `id` enviado é ignorado para ninguém sobrescrever dados de outra pessoa.
- **`@JsonIgnore` no dono.** Evita expor o usuário (e o hash da senha) nas respostas e impede que o cliente escolha o dono enviando um JSON.
- **Front-end sem framework.** A tela é feita em HTML, CSS e JavaScript puros e servida pela própria aplicação (pasta `static`), então não há build separado nem segunda hospedagem. O JavaScript monta a lista com `textContent` (e não `innerHTML`) para evitar XSS, e só aceita links `http`/`https`. Como a API usa HTTP Basic, o navegador guarda as credenciais em `sessionStorage` (somem ao fechar a aba); numa evolução, o ideal seriam tokens com expiração.
- **H2 nos testes, PostgreSQL de verdade em produção.** Os testes rodam rápido e sem depender de Docker, e o ambiente real usa o mesmo tipo de banco do desenvolvimento.
- **Perfis do Spring.** O `application.properties` serve para desenvolvimento; o `application-prod.properties` lê tudo de variáveis de ambiente (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`), então nenhuma senha de produção está no repositório.
- **Docker em duas etapas.** Uma imagem com Maven compila o projeto e outra, só com o Java, executa. A imagem final fica menor.

## Testes e CI

Os testes usam `@SpringBootTest` com MockMvc e `@WithMockUser`, cobrindo listagem, busca de id inexistente (404), criação válida (201) e dados inválidos (400). A cada push, o GitHub Actions roda a build e os testes.

![Testes passando](docs/images/testes.png)

![CI verde no GitHub Actions](docs/images/ci-verde.png)

## Limitações conhecidas

- A rota `/auth/register` é aberta e **ainda não tem limite de requisições**.
- A tela web guarda as credenciais no `sessionStorage` (adequado a um projeto de portfólio, não a um sistema em produção real).
- O esquema do banco é criado pelo Hibernate (`ddl-auto=update`); em um sistema real, o ideal é usar migrações versionadas (Flyway).
- O plano gratuito do Render e do Neon "dorme", o que deixa a primeira requisição lenta.

## Próximos passos

- [x] CRUD, validação e filtro por status
- [x] Testes automatizados e CI
- [x] PostgreSQL com Docker Compose
- [x] Login com Spring Security e autorização por dono
- [x] Deploy (Render + Neon)
- [x] Tela web simples (HTML, CSS e JavaScript) servida pela própria aplicação
- [ ] Teste automatizado de autorização entre usuários
- [x] Validação no cadastro (e-mail e tamanho mínimo da senha)
- [ ] Migrações com Flyway
- [ ] Métricas do funil de candidaturas e lembretes de acompanhamento
- [ ] Front-end em React (opcional)

## Autor

**Icaro Birochi de Souza**, concluinte de Análise e Desenvolvimento de Sistemas na FECAP.

[GitHub](https://github.com/Wkarus) · [LinkedIn](https://www.linkedin.com/in/icarosouza-dev)
