import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import '../CSS/DashboardGraficos.css';
import {
  COR_PROJETO,
  COR_TAREFA,
  ROTULOS_PROJETO,
  ROTULOS_TAREFA,
  aplicarFiltro,
  contarAtrasadas,
  contarPor,
  serieMensal,
  seriePrioridade,
  serieProgresso,
  serieResponsavel,
} from '../UTILS/dashboardDados';

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LineElement, LinearScale, PointElement, Tooltip);

const API_BASE = 'http://localhost:8080';
const STATUS_PROJETO = Object.keys(ROTULOS_PROJETO);
const STATUS_TAREFA = Object.keys(ROTULOS_TAREFA);

function CardEstatistica({ cor, icone, valor, rotulo }) {
  return (
    <div className="col-md-3 mb-3">
      <div className={`stat-card ${cor}`}>
        <i className={`fa-solid ${icone}`}></i>
        <div className="value">{valor}</div>
        <div className="label">{rotulo}</div>
      </div>
    </div>
  );
}

function CartaoGrafico({ titulo, icone, children }) {
  return (
    <div className="col-md-6">
      <div className="card">
        <div className="card-header bg-custom-primary text-white">
          <i className={`fa-solid ${icone}`}></i> {titulo}
        </div>
        <div className="card-body">
          <div className="chart-container">{children}</div>
        </div>
      </div>
    </div>
  );
}

const tooltipComPercentual = (ctx) => {
  const total = ctx.dataset.data.reduce((soma, v) => soma + v, 0);
  const pct = total ? Math.round((ctx.raw / total) * 100) : 0;
  return ` ${ctx.label}: ${ctx.raw} (${pct}%)`;
};

const opcoesBase = { responsive: true, maintainAspectRatio: false };
const eixoInteiro = { beginAtZero: true, ticks: { precision: 0, stepSize: 1 } };

function DashboardGraficos() {
  const [projetos, setProjetos] = useState([]);
  const [tarefas, setTarefas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [atualizadoEm, setAtualizadoEm] = useState(null);
  const [versao, setVersao] = useState(0);
  const [filtroStatus, setFiltroStatus] = useState(null);

  useEffect(() => {
    let ativo = true;
    Promise.all([axios.get(`${API_BASE}/projetos`), axios.get(`${API_BASE}/tarefas`)])
      .then(([resProjetos, resTarefas]) => {
        if (!ativo) return;
        setProjetos(resProjetos.data);
        setTarefas(resTarefas.data);
        setErro(null);
        setAtualizadoEm(new Date());
      })
      .catch((e) => {
        if (ativo) setErro(`Não foi possível carregar os dados da API (${e.message}). Verifique se ela está rodando em ${API_BASE}.`);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [versao]);

  const atualizar = () => {
    setCarregando(true);
    setVersao((v) => v + 1);
  };

  const alternarFiltro = (status) => setFiltroStatus((atual) => (atual === status ? null : status));

  const totaisProjeto = useMemo(() => contarPor(projetos, 'status', STATUS_PROJETO), [projetos]);
  const totaisTarefa = useMemo(() => contarPor(tarefas, 'status', STATUS_TAREFA), [tarefas]);
  const atrasadas = useMemo(() => contarAtrasadas(tarefas), [tarefas]);

  const visiveis = useMemo(() => aplicarFiltro(projetos, tarefas, filtroStatus), [projetos, tarefas, filtroStatus]);
  const totaisTarefaVisiveis = useMemo(() => contarPor(visiveis.tarefas, 'status', STATUS_TAREFA), [visiveis]);
  const mensal = useMemo(() => serieMensal(visiveis.projetos), [visiveis]);
  const prioridade = useMemo(() => seriePrioridade(visiveis.tarefas), [visiveis]);
  const responsavel = useMemo(() => serieResponsavel(visiveis.projetos), [visiveis]);
  const progresso = useMemo(() => serieProgresso(visiveis.projetos, visiveis.tarefas), [visiveis]);

  const dadosStatusProjeto = {
    labels: STATUS_PROJETO.map((s) => ROTULOS_PROJETO[s]),
    datasets: [
      {
        data: STATUS_PROJETO.map((s) => totaisProjeto[s]),
        backgroundColor: STATUS_PROJETO.map((s) => COR_PROJETO[s]),
        offset: STATUS_PROJETO.map((s) => (s === filtroStatus ? 18 : 0)),
        borderWidth: 2,
        hoverOffset: 8,
      },
    ],
  };

  const dadosStatusTarefa = {
    labels: STATUS_TAREFA.map((s) => ROTULOS_TAREFA[s]),
    datasets: [
      {
        data: STATUS_TAREFA.map((s) => totaisTarefaVisiveis[s]),
        backgroundColor: STATUS_TAREFA.map((s) => COR_TAREFA[s]),
        borderWidth: 2,
        hoverOffset: 8,
      },
    ],
  };

  const dadosMensal = {
    labels: mensal.labels,
    datasets: [
      {
        label: 'Iniciados',
        data: mensal.iniciados,
        borderColor: COR_PROJETO.ATIVO,
        backgroundColor: 'rgba(23, 162, 184, 0.15)',
        fill: true,
        tension: 0.3,
        pointRadius: 5,
        pointHoverRadius: 8,
      },
      {
        label: 'Concluídos',
        data: mensal.concluidos,
        borderColor: COR_PROJETO.CONCLUIDO,
        backgroundColor: 'rgba(40, 167, 69, 0.15)',
        fill: true,
        tension: 0.3,
        pointRadius: 5,
        pointHoverRadius: 8,
      },
    ],
  };

  const dadosPrioridade = {
    labels: prioridade.labels,
    datasets: prioridade.series.map((s) => ({
      label: ROTULOS_TAREFA[s.status],
      data: s.dados,
      backgroundColor: COR_TAREFA[s.status],
      borderRadius: 4,
    })),
  };

  const dadosResponsavel = {
    labels: responsavel.labels,
    datasets: responsavel.series.map((s) => ({
      label: ROTULOS_PROJETO[s.status],
      data: s.dados,
      backgroundColor: COR_PROJETO[s.status],
      borderRadius: 4,
    })),
  };

  const dadosProgresso = {
    labels: progresso.map((d) => d.nome),
    datasets: [
      {
        label: '% de tarefas concluídas',
        data: progresso.map((d) => d.percentual),
        backgroundColor: progresso.map((d) => (d.percentual === 100 ? COR_PROJETO.CONCLUIDO : COR_TAREFA.FAZENDO)),
        borderRadius: 4,
      },
    ],
  };

  const opcoesStatusProjeto = {
    ...opcoesBase,
    cutout: '55%',
    onClick: (_evento, elementos) => {
      if (elementos.length) alternarFiltro(STATUS_PROJETO[elementos[0].index]);
    },
    onHover: (evento, elementos) => {
      evento.native.target.style.cursor = elementos.length ? 'pointer' : 'default';
    },
    plugins: {
      legend: { position: 'right', labels: { usePointStyle: true, padding: 18 } },
      tooltip: { callbacks: { label: tooltipComPercentual } },
    },
  };

  const opcoesStatusTarefa = {
    ...opcoesBase,
    cutout: '55%',
    plugins: {
      legend: { position: 'right', labels: { usePointStyle: true, padding: 18 } },
      tooltip: { callbacks: { label: tooltipComPercentual } },
    },
  };

  const opcoesMensal = {
    ...opcoesBase,
    interaction: { mode: 'index', intersect: false },
    scales: { y: eixoInteiro, x: { grid: { display: false } } },
    plugins: { legend: { labels: { usePointStyle: true } } },
  };

  const opcoesPrioridade = {
    ...opcoesBase,
    interaction: { mode: 'index', intersect: false },
    scales: { x: { stacked: true, grid: { display: false } }, y: { ...eixoInteiro, stacked: true } },
    plugins: { legend: { labels: { usePointStyle: true } } },
  };

  const opcoesResponsavel = {
    ...opcoesBase,
    indexAxis: 'y',
    interaction: { mode: 'index', intersect: false },
    scales: { x: { ...eixoInteiro, stacked: true }, y: { stacked: true, grid: { display: false } } },
    plugins: { legend: { labels: { usePointStyle: true } } },
  };

  const opcoesProgresso = {
    ...opcoesBase,
    indexAxis: 'y',
    scales: { x: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } }, y: { grid: { display: false } } },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${progresso[ctx.dataIndex].feitas} de ${progresso[ctx.dataIndex].total} tarefas (${ctx.raw}%)`,
        },
      },
    },
  };

  return (
    <div id="conteudo">
      <div id="conteudo-geral">
        {erro && (
          <div className="alert alert-danger" role="alert">
            {erro}
          </div>
        )}
        {!erro && !carregando && projetos.length === 0 && tarefas.length === 0 && (
          <div className="alert alert-info" role="alert">
            A API respondeu, mas ainda não há projetos nem tarefas cadastrados.
          </div>
        )}

        <div className="dashboard-acoes">
          {filtroStatus ? (
            <button type="button" className="badge text-bg-dark border-0" onClick={() => setFiltroStatus(null)} title="Limpar filtro">
              Filtrando por projetos {ROTULOS_PROJETO[filtroStatus].toLowerCase()}s ✕
            </button>
          ) : (
            <span></span>
          )}
          <div className="d-flex align-items-center">
            {atualizadoEm && (
              <small className="text-muted me-3">
                Atualizado às {atualizadoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </small>
            )}
            <button type="button" className="btn btn-sm btn-outline-dark" onClick={atualizar} disabled={carregando}>
              <i className="fa-solid fa-rotate"></i> {carregando ? 'Carregando...' : 'Atualizar'}
            </button>
          </div>
        </div>

        <h6 className="text-uppercase text-muted mb-2">Projetos</h6>
        <div className="row">
          <CardEstatistica cor="bg-secondary" icone="fa-diagram-project" valor={projetos.length} rotulo="Total de Projetos" />
          <CardEstatistica cor="bg-info" icone="fa-arrows-rotate" valor={totaisProjeto.ATIVO} rotulo="Ativos" />
          <CardEstatistica cor="bg-success" icone="fa-circle-check" valor={totaisProjeto.CONCLUIDO} rotulo="Concluídos" />
          <CardEstatistica cor="bg-danger" icone="fa-circle-xmark" valor={totaisProjeto.CANCELADO} rotulo="Cancelados" />
        </div>

        <h6 className="text-uppercase text-muted mb-2">Tarefas</h6>
        <div className="row mb-2">
          <CardEstatistica cor="bg-warning" icone="fa-hourglass-half" valor={totaisTarefa.PENDENTE} rotulo="Pendentes" />
          <CardEstatistica cor="bg-primary" icone="fa-circle-play" valor={totaisTarefa.FAZENDO} rotulo="Fazendo" />
          <CardEstatistica cor="bg-success" icone="fa-square-check" valor={totaisTarefa.CONCLUIDA} rotulo="Concluídas" />
          <CardEstatistica cor="bg-dark" icone="fa-triangle-exclamation" valor={atrasadas} rotulo="Atrasadas" />
        </div>

        <div className="row">
          <CartaoGrafico titulo="Projetos por Status (clique numa fatia para filtrar)" icone="fa-chart-pie">
            <Doughnut data={dadosStatusProjeto} options={opcoesStatusProjeto} />
          </CartaoGrafico>
          <CartaoGrafico titulo="Tarefas por Status" icone="fa-chart-pie">
            <Doughnut data={dadosStatusTarefa} options={opcoesStatusTarefa} />
          </CartaoGrafico>
        </div>
        <div className="row">
          <CartaoGrafico titulo="Projetos Iniciados x Concluídos por Mês" icone="fa-calendar-days">
            <Line data={dadosMensal} options={opcoesMensal} />
          </CartaoGrafico>
          <CartaoGrafico titulo="Tarefas por Prioridade" icone="fa-flag">
            <Bar data={dadosPrioridade} options={opcoesPrioridade} />
          </CartaoGrafico>
        </div>
        <div className="row">
          <CartaoGrafico titulo="Projetos por Responsável" icone="fa-users">
            <Bar data={dadosResponsavel} options={opcoesResponsavel} />
          </CartaoGrafico>
          <CartaoGrafico titulo="Progresso por Projeto (% de tarefas concluídas)" icone="fa-bars-progress">
            <Bar data={dadosProgresso} options={opcoesProgresso} />
          </CartaoGrafico>
        </div>
      </div>
    </div>
  );
}

export default DashboardGraficos;
