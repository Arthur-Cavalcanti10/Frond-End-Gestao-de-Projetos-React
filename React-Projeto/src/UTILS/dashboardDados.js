// Funções puras que transformam as listas da sgp-api (GET /projetos e GET /tarefas)
// em séries prontas para os gráficos do dashboard.
//
// Enums reais da API:
//   ProjetoStatus: ATIVO | CONCLUIDO | CANCELADO
//   TarefaStatus : PENDENTE | FAZENDO | CONCLUIDA
//   Prioridade   : BAIXA | MEDIA | ALTA

export const ROTULOS_PROJETO = { ATIVO: 'Ativo', CONCLUIDO: 'Concluído', CANCELADO: 'Cancelado' };
export const ROTULOS_TAREFA = { PENDENTE: 'Pendente', FAZENDO: 'Fazendo', CONCLUIDA: 'Concluída' };
export const ROTULOS_PRIORIDADE = { BAIXA: 'Baixa', MEDIA: 'Média', ALTA: 'Alta' };

export const COR_PROJETO = { ATIVO: '#17a2b8', CONCLUIDO: '#28a745', CANCELADO: '#dc3545' };
export const COR_TAREFA = { PENDENTE: '#ffc107', FAZENDO: '#0d6efd', CONCLUIDA: '#28a745' };

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const SEM_RESPONSAVEL = 'Sem responsável';

/** Aceita "2026-01-15" ou [2026, 1, 15] (formas que o Jackson pode devolver). */
export function parseData(valor) {
  if (!valor) return null;
  if (Array.isArray(valor)) return new Date(valor[0], valor[1] - 1, valor[2]);
  const [ano, mes, dia] = String(valor).split('-').map(Number);
  if (!ano || !mes || !dia) return null;
  return new Date(ano, mes - 1, dia);
}

const chaveMes = (data) => `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;

const rotuloMes = (chave) => {
  const [ano, mes] = chave.split('-').map(Number);
  return `${MESES[mes - 1]}/${String(ano).slice(2)}`;
};

const nomeResponsavel = (projeto) => projeto.responsavel?.nome || SEM_RESPONSAVEL;

/** Conta itens por valor de `campo`, começando com todas as chaves em zero. */
export function contarPor(lista, campo, chaves) {
  const contagem = Object.fromEntries(chaves.map((chave) => [chave, 0]));
  lista.forEach((item) => {
    if (item[campo] in contagem) contagem[item[campo]] += 1;
  });
  return contagem;
}

/** Tarefas com prazo vencido que ainda não foram concluídas. */
export function contarAtrasadas(tarefas, hoje = new Date()) {
  const inicioDoDia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return tarefas.filter((tarefa) => {
    const prazo = parseData(tarefa.dataConclusao);
    return tarefa.status !== 'CONCLUIDA' && prazo && prazo < inicioDoDia;
  }).length;
}

/** Aplica o filtro por status de projeto às duas listas (null = sem filtro). */
export function aplicarFiltro(projetos, tarefas, statusProjeto) {
  if (!statusProjeto) return { projetos, tarefas };
  const projetosFiltrados = projetos.filter((p) => p.status === statusProjeto);
  const ids = new Set(projetosFiltrados.map((p) => p.id));
  return {
    projetos: projetosFiltrados,
    tarefas: tarefas.filter((t) => t.projeto && ids.has(t.projeto.id)),
  };
}

/** Projetos iniciados x concluídos por mês, sem buracos entre o primeiro e o último mês. */
export function serieMensal(projetos) {
  const iniciados = {};
  const concluidos = {};
  projetos.forEach((projeto) => {
    const inicio = parseData(projeto.dataInicio);
    if (inicio) iniciados[chaveMes(inicio)] = (iniciados[chaveMes(inicio)] || 0) + 1;
    const fim = parseData(projeto.dataConclusao);
    if (projeto.status === 'CONCLUIDO' && fim) concluidos[chaveMes(fim)] = (concluidos[chaveMes(fim)] || 0) + 1;
  });

  const existentes = [...Object.keys(iniciados), ...Object.keys(concluidos)].sort();
  const meses = [];
  if (existentes.length) {
    const [anoIni, mesIni] = existentes[0].split('-').map(Number);
    const [anoFim, mesFim] = existentes[existentes.length - 1].split('-').map(Number);
    let ano = anoIni;
    let mes = mesIni;
    while (ano < anoFim || (ano === anoFim && mes <= mesFim)) {
      meses.push(`${ano}-${String(mes).padStart(2, '0')}`);
      mes += 1;
      if (mes > 12) {
        mes = 1;
        ano += 1;
      }
    }
  }

  return {
    labels: meses.map(rotuloMes),
    iniciados: meses.map((m) => iniciados[m] || 0),
    concluidos: meses.map((m) => concluidos[m] || 0),
  };
}

/** Tarefas por prioridade, separadas por status (uma série por status). */
export function seriePrioridade(tarefas) {
  const prioridades = Object.keys(ROTULOS_PRIORIDADE);
  return {
    labels: prioridades.map((p) => ROTULOS_PRIORIDADE[p]),
    series: Object.keys(ROTULOS_TAREFA).map((status) => ({
      status,
      dados: prioridades.map((p) => tarefas.filter((t) => t.prioridade === p && t.status === status).length),
    })),
  };
}

/** Top 10 responsáveis por quantidade de projetos, separados por status. */
export function serieResponsavel(projetos) {
  const total = {};
  projetos.forEach((p) => {
    total[nomeResponsavel(p)] = (total[nomeResponsavel(p)] || 0) + 1;
  });
  const nomes = Object.entries(total)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([nome]) => nome);

  return {
    labels: nomes,
    series: Object.keys(ROTULOS_PROJETO).map((status) => ({
      status,
      dados: nomes.map((nome) => projetos.filter((p) => nomeResponsavel(p) === nome && p.status === status).length),
    })),
  };
}

/** Top 10 projetos (por nº de tarefas) com o % de tarefas concluídas. */
export function serieProgresso(projetos, tarefas) {
  return projetos
    .map((projeto) => {
      const doProjeto = tarefas.filter((t) => t.projeto && t.projeto.id === projeto.id);
      const feitas = doProjeto.filter((t) => t.status === 'CONCLUIDA').length;
      return {
        nome: projeto.nome,
        total: doProjeto.length,
        feitas,
        percentual: doProjeto.length ? Math.round((feitas / doProjeto.length) * 100) : 0,
      };
    })
    .filter((d) => d.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
}
