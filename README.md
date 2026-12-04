# Help Desk

Sistema básico de controle de chamados e suporte técnico, desenvolvido para a disciplina de **Banco de Dados I**.

O back-end é escrito em **Java puro** (servidor HTTP do JDK + JDBC, sem frameworks), o banco é **PostgreSQL** e o front-end usa apenas **HTML, CSS e JavaScript**.

## Funcionalidades

- **Abrir chamado** com solicitante, atendente (triagem), categoria, prioridade, título e descrição. O chamado nasce com status *Aberto* e a data de abertura é gravada automaticamente.
- **Listar chamados** com filtro por status (Aberto, Em atendimento, Resolvido) e contagem por status.
- **Histórico do chamado** com dados do solicitante, atendente e técnico, datas, tempos (até o atendimento, de atendimento e total) e a linha do tempo de interações, diagnósticos e soluções.
- **Chamados do mês**: busca por ano e mês de abertura.
- **Pessoas**: lista de solicitantes (com departamento), atendentes (com turno) e técnicos (com especialidade).

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Banco de dados | PostgreSQL |
| Back-end | Java (JDK `com.sun.net.httpserver` + JDBC) |
| Driver | PostgreSQL JDBC (`lib/postgresql.jar`) |
| Front-end | HTML, CSS e JavaScript puros |

## Modelo de dados

O modelo físico segue a 3ª Forma Normal e tem 12 tabelas:

- **Domínios:** `departamento`, `especialidade`, `categoria`, `prioridade`, `status_chamado`, `tipo_interacao`
- **Pessoas:** `pessoa` (dados comuns), com os papéis `solicitante`, `atendente` e `tecnico` (PK = FK de `pessoa`)
- **Movimento:** `chamado` e `interacao`

Regras garantidas no próprio banco: e-mail único, turno válido, datas coerentes (atendimento não pode ser anterior à abertura, encerramento não pode ser anterior ao atendimento) e uma *trigger* (`trg_valida_chamado`) que valida o fluxo de status **Aberto → Em atendimento → Resolvido**.

## Estrutura do projeto

```
helpdesk-app/
├── lib/        driver JDBC do PostgreSQL (postgresql.jar)
├── sql/
│   ├── 01_ddl_helpdesk.sql   cria o schema e as tabelas
│   ├── 02_dml_helpdesk.sql   insere os dados de exemplo
│   └── 03_dql_helpdesk.sql   consultas usadas pela aplicação
├── src/
│   └── Main.java             servidor HTTP + acesso ao banco (JDBC)
├── web/
│   ├── index.html
│   ├── app.js
│   └── style.css
└── README.md
```

## Como executar

### Pré-requisitos

- JDK 17 ou superior
- PostgreSQL instalado e em execução

### 1. Criar o banco

No pgAdmin (ou no `psql`), crie um banco chamado `helpdesk` e execute, **nesta ordem**, dentro dele:

1. `sql/01_ddl_helpdesk.sql`: apaga e recria o schema `helpdesk` com todas as tabelas
2. `sql/02_dml_helpdesk.sql`: insere os dados de exemplo

O `sql/03_dql_helpdesk.sql` é opcional e serve para testar as consultas.

> Para recomeçar do zero, execute o `01` e depois o `02` novamente.

### 2. Compilar e rodar

No PowerShell, dentro da pasta que contém `lib`, `sql`, `src` e `web`:

```powershell
javac -d out src\Main.java
java -cp "out;lib\postgresql.jar" Main
```

Tem que aparecer `Help Desk em http://localhost:9090`. Deixe o terminal aberto e acesse **http://localhost:9090** no navegador.

> No Linux ou macOS, troque `;` por `:` e `\` por `/`:
> `java -cp "out:lib/postgresql.jar" Main`

### 3. Configuração

Os valores padrão são:

| Variável | Padrão |
|---|---|
| `PORTA` | `9090` |
| `DB_URL` | `jdbc:postgresql://localhost:5433/helpdesk?currentSchema=helpdesk` |
| `DB_USER` | `postgres` |
| `DB_PASS` | `1234` |

Se o seu PostgreSQL usa outra porta ou senha (a porta padrão do PostgreSQL é `5432`), defina as variáveis antes de rodar o `java`:

```powershell
$env:DB_URL  = "jdbc:postgresql://localhost:5432/helpdesk?currentSchema=helpdesk"
$env:DB_USER = "postgres"
$env:DB_PASS = "suasenha"
$env:PORTA   = "8080"
java -cp "out;lib\postgresql.jar" Main
```

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `BindException: Address already in use` | A porta já está em uso. Feche o servidor anterior ou defina outra `PORTA`. |
| `No suitable driver found` | O `postgresql.jar` não está em `lib` ou o `-cp` está errado. |
| `relação "chamado" não existe` | Os scripts `01` e `02` não foram executados no banco certo, ou o `DB_URL` aponta para outra porta/servidor. |
| `password authentication failed` | A senha do PostgreSQL é diferente de `1234`. Defina `DB_PASS`. |
| Página sem estilo ou 404 | O terminal não está na pasta que contém `web`. |

## API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/chamados` | Lista os chamados |
| POST | `/api/chamados` | Abre um chamado (corpo `application/x-www-form-urlencoded`: `titulo`, `descricao`, `id_solicitante`, `id_atendente`, `id_categoria`, `id_prioridade`) |
| GET | `/api/resumo` | Total de chamados por status |
| GET | `/api/historico?id=` | Dados, tempos e interações de um chamado |
| GET | `/api/chamados-mes?ano=&mes=` | Chamados abertos em um mês |
| GET | `/api/solicitantes` | Lista de solicitantes |
| GET | `/api/atendentes` | Lista de atendentes |
| GET | `/api/tecnicos` | Lista de técnicos |
| GET | `/api/categorias` | Categorias |
| GET | `/api/prioridades` | Prioridades |

## Limitações

Esta versão cobre a abertura e a consulta de chamados. Ainda **não** estão implementados na interface: cadastro de pessoas, atribuição de técnico, registro de interações e encerramento do chamado.

A senha padrão no código (`1234`) é apenas para uso local e acadêmico. Em outro ambiente, use as variáveis de ambiente.

## Equipe

- Allan Maia Lima
- Mateus da Silva Tavares Filho
- Miguel Angelo Sales Lirio de Souza
- Paulo Gabriel Menezes Marques
- Yago Luiggi Sacchi Sena
