# SGP — Front-End React (Sistema de Gestão de Projetos)

Interface web em **React** para o Sistema de Gestão de Projetos (SGP). Permite gerenciar **usuários**, **projetos** e **tarefas** e acompanhar tudo em um **dashboard com gráficos interativos**. Os dados vêm da API REST `sgp-api` (Spring Boot).

> Projeto em desenvolvimento.

## Funcionalidades

| Tela | Rota | O que faz |
|---|---|---|
| **Dashboard** | `/` | Cards e 6 gráficos com os dados de projetos e tarefas (veja abaixo) |
| **Usuários** | `/usuario` | Cadastro, edição, exclusão e listagem com filtro por nome, CPF, e-mail e status |
| **Projetos** | `/projeto` | Cadastro, exclusão e listagem com filtro por nome e responsável |
| **Tarefas** | `/tarefa` | Cadastro, exclusão e listagem com filtro por status, prioridade e projeto |

### Dashboard

- **Cards de projetos:** total, ativos, concluídos e cancelados.
- **Cards de tarefas:** pendentes, fazendo, concluídas e atrasadas (prazo vencido e não concluídas).
- **Gráficos:** projetos por status, tarefas por status, projetos iniciados x concluídos por mês, tarefas por prioridade, projetos por responsável e progresso (% de tarefas concluídas) por projeto.
- **Interatividade:** tooltips, legendas clicáveis e filtro por clique. Clicar numa fatia de "Projetos por status" filtra os demais gráficos, e clicar de novo limpa o filtro.

## Tecnologias

- [React 19](https://react.dev/) + [Vite](https://vite.dev/)
- [React Router](https://reactrouter.com/) para as rotas
- [Bootstrap](https://getbootstrap.com/) e [React-Bootstrap](https://react-bootstrap.netlify.app/) para o layout
- [Axios](https://axios-http.com/) para consumir a API
- [Chart.js](https://www.chartjs.org/) + [react-chartjs-2](https://react-chartjs-2.js.org/) para os gráficos
- ESLint

## Pré-requisitos

- [Node.js](https://nodejs.org/) 18 ou superior (recomendado 20+)
- **API `sgp-api` rodando em `http://localhost:8080`** (Java 17, Spring Boot e MySQL com o banco `bd_sgp`)

## Como rodar

```bash
# 1. clonar o repositório
git clone https://github.com/Arthur-Cavalcanti10/Frond-End-Gest-o-de-Projetos-React.git
cd Frond-End-Gest-o-de-Projetos-React/React-Projeto

# 2. instalar as dependências
npm install

# 3. subir o servidor de desenvolvimento
npm run dev
```

O Vite mostra o endereço no terminal, normalmente `http://localhost:5173`.

### Outros scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento com hot reload |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm run preview` | Serve localmente a build de produção |
| `npm run lint` | Roda o ESLint |

## Integração com a API

Os endereços da API estão escritos diretamente nos componentes (`http://localhost:8080`). Endpoints utilizados:

| Recurso | Endpoints |
|---|---|
| Usuários | `GET /usuarios`, `POST /usuarios/cadastrar`, `PUT /usuarios/{id}`, `DELETE /usuarios/{id}` |
| Projetos | `GET /projetos`, `POST /projetos/cadastrar`, `DELETE /projetos/{id}` |
| Tarefas | `GET /tarefas`, `POST /tarefas/cadastrar`, `DELETE /tarefas/{id}` |

Valores aceitos pela API:

- **Status do projeto:** `ATIVO`, `CONCLUIDO`, `CANCELADO`
- **Status da tarefa:** `PENDENTE`, `FAZENDO`, `CONCLUIDA`
- **Prioridade da tarefa:** `BAIXA`, `MEDIA`, `ALTA`
- **Status do usuário:** `ATIVO`, `INATIVO`

> **CORS:** como o front roda em outra porta (5173) que a API (8080), a API precisa permitir essa origem (por exemplo com `@CrossOrigin` nos controllers). Sem isso o navegador bloqueia as requisições.

## Estrutura do projeto

```
React-Projeto/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx                  # ponto de entrada (Router)
    ├── COMPONENTES/
    │   ├── Dashboard.jsx         # layout: topo, menu e rotas
    │   ├── Home.jsx              # página inicial (renderiza o dashboard)
    │   ├── DashboardGraficos.jsx # cards e gráficos
    │   ├── Usuario.jsx, ListaUsuario.jsx, CadastroUsuario.jsx
    │   ├── Projeto.jsx, ListaProjeto.jsx, CadastroProjeto.jsx
    │   └── Tarefa.jsx, ListaTarefa.jsx, CadastroTarefa.jsx
    ├── UTILS/
    │   └── dashboardDados.js     # agregação dos dados para os gráficos
    ├── CSS/                      # estilos por tela
    └── IMG/                      # logo e imagens
```

## Próximos passos

- [ ] Edição de projetos e tarefas
- [ ] Exportação em PDF (os botões já existem na interface, mas ainda não estão ligados)
- [ ] Centralizar a URL da API em uma variável de ambiente (`.env`)
- [ ] Autenticação e login

## Autor

**Arthur Cavalcanti** — [@Arthur-Cavalcanti10](https://github.com/Arthur-Cavalcanti10)
