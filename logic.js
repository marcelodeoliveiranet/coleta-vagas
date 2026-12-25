// Lógica pura (sem DOM): normalização, filtros, contagens e CSV. Testável com Node.
(function (root) {
  'use strict';
  const sem = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const ETAPAS = [['nova', 'Nova'], ['triada', 'Triada'], ['interessa', 'Interessa'], ['candidatei', 'Candidatei'], ['descartada', 'Descartada']];
  const MODELOS = { remoto: 'Remoto', hibrido: 'Híbrido', presencial: 'Presencial' };
  const TIPOS = { desenvolvimento: 'Desenvolvimento', arquitetura: 'Arquitetura', lideranca: 'Liderança' };

  // Vocabulário do perfil (window.NIVEIS / window.TIPOS_CARGO, vindos do banco): código, rótulo e aliases -> rótulo.
  // Sem ele (página aberta sem dados), valem os padrões abaixo.
  let NIVEL_MAP = null, TIPO_MAP = null;
  function mapaRotulos(lista, vazio) {
    const m = new Map();
    (lista || []).forEach((i) => [i.codigo, i.rotulo].concat(i.aliases || []).forEach((x) => m.set(sem(x), i.rotulo)));
    const nao = (lista || []).find((i) => i.codigo === 'nao-identificado');
    m.set('', nao ? nao.rotulo : vazio);
    m.set('__outro', nao ? nao.rotulo : vazio);
    return m;
  }
  function configurarVocab(niveis, tipos) {
    NIVEL_MAP = niveis && niveis.length ? mapaRotulos(niveis, 'Não informado') : null;
    TIPO_MAP = tipos && tipos.length ? mapaRotulos(tipos, 'Não classificado') : null;
  }
  function nivelDe(v) {
    const s = sem(v.nivel);
    if (NIVEL_MAP) return NIVEL_MAP.get(s) || NIVEL_MAP.get('__outro');
    if (s === 'senior') return 'Sênior';
    if (s === 'pleno') return 'Pleno';
    if (s === 'junior') return 'Júnior';
    if (s.indexOf('pleno-s') === 0) return 'Pleno/Sênior';
    return 'Não informado';
  }
  const modeloDe = (v) => MODELOS[sem(v.modelo)] || 'Não informado';
  // Remoto x não remoto (híbrido e presencial juntos); vazio = modelo não informado.
  const remotoDe = (v) => { const m = sem(v.modelo); return m === 'remoto' ? 'Remoto' : (m === 'hibrido' || m === 'presencial') ? 'Não remoto' : 'Não informado'; };
  const abrangenciaDe = (v) => { const a = sem(v.abrangencia); return a === 'nacional' ? 'Nacional' : a === 'internacional' ? 'Internacional' : 'A classificar'; };
  // Legenda de países (ISO) e estados (UF): nome completo e região. Valores soltos do banco ("México", "MX") caem no mesmo código.
  const PAISES = {
    US: ['Estados Unidos', 'América do Norte'], CA: ['Canadá', 'América do Norte'], MX: ['México', 'América do Norte'],
    GB: ['Reino Unido', 'Europa'], PT: ['Portugal', 'Europa'], DE: ['Alemanha', 'Europa'], NL: ['Países Baixos', 'Europa'],
    IE: ['Irlanda', 'Europa'], BE: ['Bélgica', 'Europa'], RO: ['Romênia', 'Europa'],
    CO: ['Colômbia', 'América Latina'], AR: ['Argentina', 'América Latina'], CL: ['Chile', 'América Latina'], PE: ['Peru', 'América Latina'],
    VE: ['Venezuela', 'América Latina'], CR: ['Costa Rica', 'América Latina'], GT: ['Guatemala', 'América Latina'], HN: ['Honduras', 'América Latina'],
    LATAM: ['América Latina (região, sem país definido)', 'América Latina']
  };
  const UFS = {
    SP: 'São Paulo', RJ: 'Rio de Janeiro', MG: 'Minas Gerais', PR: 'Paraná', SC: 'Santa Catarina', RS: 'Rio Grande do Sul', BA: 'Bahia',
    TO: 'Tocantins', AM: 'Amazonas', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', PE: 'Pernambuco', CE: 'Ceará'
  };
  const ALIAS_PAIS = {};
  Object.keys(PAISES).forEach((c) => { ALIAS_PAIS[sem(c)] = c; ALIAS_PAIS[sem(PAISES[c][0])] = c; });
  ALIAS_PAIS[sem('Estados Unidos')] = 'US'; ALIAS_PAIS[sem('Holanda')] = 'NL'; ALIAS_PAIS[sem('Países Baixos')] = 'NL'; ALIAS_PAIS[sem('América Latina')] = 'LATAM';
  // Nacional: "BR-UF" (ou "BR-?" sem estado); internacional: código ISO do país (nome solto não reconhecido fica como veio).
  const localDe = (v) => {
    const a = abrangenciaDe(v);
    if (a === 'Internacional') { const p = v.pais || ''; return p ? (ALIAS_PAIS[sem(p)] || p) : 'País não informado'; }
    if (a === 'Nacional') { const e = String(v.estado || '').trim().toUpperCase(); return e ? 'BR-' + e : 'BR-?'; }
    return 'A classificar';
  };
  // Legenda detalhada de uma chave de localDe: { nome, regiao }.
  function localLegenda(k) {
    if (k.indexOf('BR-') === 0) {
      const e = k.slice(3);
      if (e === '?') return { nome: 'Brasil (estado não informado)', regiao: 'Brasil' };
      const ufs = e.split(/\s*,\s*/);
      return { nome: ufs.map((u) => (UFS[u] ? UFS[u] + ' (' + u + ')' : u)).join(' + '), regiao: 'Brasil' };
    }
    if (PAISES[k]) return { nome: PAISES[k][0] + (k === 'LATAM' ? '' : ' (' + k + ')'), regiao: PAISES[k][1] };
    return { nome: k, regiao: '' };
  }
  // Empresa para ranking: tira "(inferido ...)" e trata vazio/lixo de importação ("- Data: ...") como sem empresa (null).
  // Intermediárias de recrutamento: a empresa final da vaga pode ser outra. Lista fixa (front-end), casada pelo início do nome normalizado.
  // Para incluir outra, é só acrescentar o nome aqui.
  const INTERMEDIARIAS = ['Jobgether', 'BairesDev', 'Jobbol'];
  const ehIntermediaria = (nome) => { const n = sem(nome); return INTERMEDIARIAS.some((i) => n === sem(i) || n.indexOf(sem(i) + ' ') === 0); };
  function empresaDe(v) {
    const e = String(v.empresa || '').replace(/\s*\((inferid[oa][^)]*)\)\s*/gi, ' ').replace(/\s+/g, ' ').trim();
    if (!e || e === '?' || /^-\s*data:/i.test(e) || /^[-—–]+$/.test(e)) return null;
    return e;
  }
  const semId = (v) => !String(v.linkedin_id || '').trim() && !String(v.id_externo || '').trim();
  // Salário por moeda e período, sem converter nada: n, mínimo, mediana (do ponto médio de cada faixa) e máximo.
  function salarioPorMoeda(vagas) {
    const g = new Map();
    vagas.forEach((v) => {
      const mn = v.salario_min, mx = v.salario_max;
      if (mn == null && mx == null) return;
      const k = (String(v.salario_moeda || '?').toUpperCase()) + '|' + (sem(v.salario_periodo) || '?');
      if (!g.has(k)) g.set(k, []);
      g.get(k).push({ lo: mn != null ? mn : mx, hi: mx != null ? mx : mn, mid: mn != null && mx != null ? (mn + mx) / 2 : (mn != null ? mn : mx) });
    });
    const med = (a) => { const b = a.slice().sort((x, y) => x - y), m = Math.floor(b.length / 2); return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
    return [...g].map(([k, a]) => { const [moeda, periodo] = k.split('|'); return { moeda, periodo, n: a.length, min: Math.min.apply(null, a.map((x) => x.lo)), mediana: med(a.map((x) => x.mid)), max: Math.max.apply(null, a.map((x) => x.hi)) }; })
      .sort((a, b) => b.n - a.n || (a.moeda < b.moeda ? -1 : 1));
  }
  // Moeda e período do quadro de salário: só para a dica (title) ao passar o mouse; o texto da tabela não muda.
  const MOEDAS_NOME = { BRL: 'real brasileiro', USD: 'dólar americano', EUR: 'euro', GBP: 'libra esterlina (Reino Unido)', CAD: 'dólar canadense', AUD: 'dólar australiano', CHF: 'franco suíço', MXN: 'peso mexicano', ARS: 'peso argentino', COP: 'peso colombiano', CLP: 'peso chileno', PEN: 'sol peruano', PLN: 'zloty polonês', INR: 'rupia indiana', JPY: 'iene japonês' };
  const PERIODOS_NOME = { anual: 'por ano', mensal: 'por mês', hora: 'por hora' };
  function dicaMoedaPeriodo(moeda, periodo) {
    const m = String(moeda || '?').toUpperCase(), nome = MOEDAS_NOME[m];
    const p = PERIODOS_NOME[sem(periodo)];
    return m + ': ' + (nome ? nome.charAt(0).toUpperCase() + nome.slice(1) : 'moeda não catalogada') + ' · ' + (p || 'período não catalogado (' + (periodo || '?') + ')');
  }
  // Dias entre publicada_em e a data de referência (exportação dos dados). null quando não há data (nunca se estima).
  function diasAbertas(v, refISO) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v.publicada_em || '')), r = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(refISO || ''));
    if (!m || !r) return null;
    const d = Math.round((Date.UTC(+r[1], +r[2] - 1, +r[3]) - Date.UTC(+m[1], +m[2] - 1, +m[3])) / 86400000);
    return d >= 0 ? d : null;
  }
  // Idade da vaga. pb = data-base, pp = dia (exata) | aprox | min (pelo menos), calculados em scripts/idade_vagas.py.
  // Cortes medidos em 25/12/2026 reabrindo 150 vagas do LinkedIn: fechadas 22% até 14 dias, 48% de 15 a 30, 68% acima de 30.
  const IDADES = ['Até 14 dias', '15 a 30 dias', 'Mais de 30 dias', 'Desconhecida'];
  function idadeDe(v, refISO) {
    const pb = v.pb || v.publicada_em || v.data_vista, tipo = v.pp || (v.publicada_em ? (v.publicada_em_prec && v.publicada_em_prec !== 'dia' ? 'aprox' : 'dia') : 'min');
    const d = diasAbertas({ publicada_em: pb }, refISO);
    if (d == null) return { d: null, tipo, faixa: IDADES[3], txt: '—' };
    // "pelo menos N dias" só decide a faixa quando já passou do último corte
    const faixa = d > 30 ? IDADES[2] : tipo === 'min' ? IDADES[3] : d > 14 ? IDADES[1] : IDADES[0];
    return { d, tipo, faixa, txt: (tipo === 'min' ? '≥' : tipo === 'aprox' ? '~' : '') + d };
  }
  // Candidatura: só o que a página mostrou na última leitura; sem anotação = não se sabe se continua aberta.
  const CANDIDATURAS = ['Sem aviso de fechada', 'Já fechada'];
  const fechadaDe = (v) => v.ca === 'fechada' || v.ca === 'nao_aceita_agora';
  const candidaturaDe = (v) => CANDIDATURAS[fechadaDe(v) ? 1 : 0];
  function mediana(a) { const b = a.slice().sort((x, y) => x - y), m = Math.floor(b.length / 2); return b.length ? (b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2) : null; }
  const PLATAFORMAS = { linkedin: 'LinkedIn', programathor: 'Programathor', indeed: 'Indeed', gupy: 'Gupy' };
  const plataformaDe = (v) => { const p = sem(v.plataforma) || 'linkedin'; return PLATAFORMAS[p] || (p.charAt(0).toUpperCase() + p.slice(1)); };
  // Salário mensal em BRL (média da faixa; anual/12). Outra moeda ou por hora: não converte (null).
  function salarioMensalBRL(v) {
    const mn = v.salario_min, mx = v.salario_max;
    if ((mn == null && mx == null) || sem(v.salario_moeda) !== 'brl') return null;
    const per = sem(v.salario_periodo);
    if (per !== 'mensal' && per !== 'anual') return null;
    const base = mn != null && mx != null ? (mn + mx) / 2 : (mn != null ? mn : mx);
    return per === 'anual' ? base / 12 : base;
  }
  const FAIXAS = ['Até R$ 8 mil', 'R$ 8 a 12 mil', 'R$ 12 a 16 mil', 'R$ 16 a 20 mil', 'Acima de R$ 20 mil', 'Outra moeda ou período', 'Não informado'];
  function faixaSalarioDe(v) {
    if (v.salario_min == null && v.salario_max == null) return 'Não informado';
    const m = salarioMensalBRL(v);
    if (m == null) return 'Outra moeda ou período';
    return m < 8000 ? FAIXAS[0] : m < 12000 ? FAIXAS[1] : m < 16000 ? FAIXAS[2] : m < 20000 ? FAIXAS[3] : FAIXAS[4];
  }
  function salarioTxt(v) {
    const mn = v.salario_min, mx = v.salario_max;
    if (mn == null && mx == null) return '';
    const f = (x) => Number(x).toLocaleString('pt-BR');
    const faixa = mn != null && mx != null && mn !== mx ? f(mn) + ' a ' + f(mx) : f(mn != null ? mn : mx);
    return (v.salario_moeda || '') + ' ' + faixa + '/' + (v.salario_periodo || '');
  }
  const tipoDe = (v) => (TIPO_MAP ? (TIPO_MAP.get(sem(v.tipo_cargo)) || TIPO_MAP.get('__outro')) : (TIPOS[sem(v.tipo_cargo)] || 'Não classificado'));
  const mesDe = (v) => (v.data_vista || '').slice(0, 7) || 'sem data';
  const temObs = (v) => !!(v.obs && String(v.obs).trim());

  function compilar(conceitos) {
    return conceitos.map((g) => ({
      grupo: g.grupo,
      itens: g.itens.map((i) => ({ nome: i.nome, src: i.re, re: new RegExp(i.re, 'i') }))
    }));
  }
  // Calcula, uma vez por vaga, o texto de busca e o conjunto de conceitos citados na descrição.
  function marcar(vagas, comp) {
    vagas.forEach((v) => {
      const t = v.descricao || '';
      v._txt = sem([v.titulo, v.empresa, t].join(' '));
      v._c = new Set();
      comp.forEach((g) => g.itens.forEach((i) => { if (i.re.test(t)) v._c.add(i.nome); }));
    });
  }
  function filtrar(vagas, f) {
    const q = sem(f.q);
    return vagas.filter((v) => {
      if (f.status === 'ativas' && v.status === 'descartada') return false;
      if (f.status && f.status !== 'ativas' && f.status !== 'todas' && v.status !== f.status) return false;
      if (v.duplicata_de) return false;   // mesma vaga já contada em outra plataforma
      if (f.plataforma && plataformaDe(v) !== f.plataforma) return false;
      if (f.salario && faixaSalarioDe(v) !== f.salario) return false;
      if (f.nivel && nivelDe(v) !== f.nivel) return false;
      if (f.modelo && modeloDe(v) !== f.modelo) return false;
      if (f.abrangencia && abrangenciaDe(v) !== f.abrangencia) return false;
      if (f.remoto && remotoDe(v) !== f.remoto) return false;
      if (f.tipo && tipoDe(v) !== f.tipo) return false;
      if (f.origem && (v.origem || '?') !== f.origem) return false;
      if (f.qualidade && qualidadeDe(v) !== f.qualidade) return false;
      if (f.idade && (v._idade || {}).faixa !== f.idade) return false;
      if (f.candidatura && candidaturaDe(v) !== f.candidatura) return false;
      if (f.conceito && !(v._c && v._c.has(f.conceito))) return false;
      if (f.obs && !temObs(v)) return false;
      if (q && (v._txt || '').indexOf(q) < 0) return false;
      return true;
    });
  }
  function contar(vagas, fn) {
    const m = new Map();
    vagas.forEach((v) => { const k = fn(v); m.set(k, (m.get(k) || 0) + 1); });
    return [...m].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n || (a.k < b.k ? -1 : 1));
  }
  function contarEtapas(vagas) {
    return ETAPAS.map(([k, l]) => ({ k: l, chave: k, n: vagas.filter((v) => v.status === k).length }));
  }
  function contarConceitos(vagas, comp) {
    const total = vagas.length || 1;
    return comp.map((g) => ({
      grupo: g.grupo,
      itens: g.itens.map((i) => {
        const n = vagas.filter((v) => v._c && v._c.has(i.nome)).length;
        return { nome: i.nome, n, pct: Math.round((100 * n) / total) };
      }).sort((a, b) => b.n - a.n || (a.nome < b.nome ? -1 : 1))
    }));
  }
  // Peso das tecnologias (campo `peso` do banco: e = exigido, d = desejável, m = mencionado; sem peso = não classificado).
  // Base: só vagas com seção de requisitos/diferenciais (v.est). Pares exigidos só por causa do título (v.ts) ficam à parte.
  const OU_TAGS = ['RabbitMQ', 'Kafka', 'GitHub Actions', 'Azure DevOps'];
  function contarPesos(vagas) {
    const base = vagas.filter((v) => v.est);
    const m = new Map();
    base.forEach((v) => (v.tecs || []).forEach((t) => {
      if (!m.has(t)) m.set(t, { nome: t, n: 0, e: 0, d: 0, m: 0, sem: 0, ts: 0, ou: 0, vagas: [] });
      const r = m.get(t), p = (v.pw || {})[t];
      r.n++; r.vagas.push(v);
      if (p === 'e') { if ((v.ts || []).indexOf(t) >= 0) r.ts++; else { r.e++; if ((v.ou || []).indexOf(t) >= 0) r.ou++; } }
      else if (p === 'd') r.d++;
      else if (p === 'm') r.m++;
      else r.sem++;
    }));
    const pct = (x) => (base.length ? Math.round((1000 * x) / base.length) / 10 : 0);
    const linhas = [...m.values()].map((r) => Object.assign(r, { pe: pct(r.e), pd: pct(r.d), pm: pct(r.m) }))
      .sort((a, b) => b.e - a.e || b.d - a.d || b.n - a.n || (a.nome < b.nome ? -1 : 1));
    return { base: base.length, total: vagas.length, linhas };
  }
  const qualidadeDe = (v) => v.q || 'Sem nota';
  // Rótulos, pais/filhos e grupos da tabela "Exigido x desejável". Só apresentação: o nome canônico do banco não muda.
  const PAIS_GENERICOS = ['.NET', 'ASP.NET', 'AWS', 'Azure', 'Entity Framework', 'GitHub', 'SQL'];   // pai cujo rótulo vira "(menção genérica)"
  const GRUPO_BASE = 'Linguagens e base', GRUPO_OUTRAS = 'Outras';
  const BASE_TECS = ['C#', 'F#', 'VB.NET', '.NET', 'ASP.NET', 'ASP.NET Core', 'Web API', 'Git', 'SQL', 'HTML', 'CSS', 'JavaScript', 'TypeScript', 'Python', 'Java', 'Go', 'PHP', 'Node.js'];
  // Pai = etiqueta que é o início do nome de outra ("SQL" e "SQL Server"). Detectado pelos dados, não por lista fixa.
  function paisFilhos(tags) {
    const u = [...new Set(tags)], m = new Map();
    u.forEach((x) => { const f = u.filter((y) => y !== x && y.indexOf(x + ' ') === 0); if (f.length) m.set(x, f); });
    return m;
  }
  const rotuloTec = (nome, pais) => (PAIS_GENERICOS.indexOf(nome) >= 0 && pais.has(nome) ? nome + ' (menção genérica)' : nome);
  // Grupo da etiqueta: lista fixa de base; depois conceito de mesmo nome; depois a regex de algum conceito; senão "Outras".
  function grupoDaTec(nome, comp) {
    if (BASE_TECS.indexOf(nome) >= 0) return GRUPO_BASE;
    const n = sem(nome);
    for (const g of comp) if (g.itens.some((i) => sem(i.nome) === n)) return g.grupo;
    for (const g of comp) if (g.itens.some((i) => i.re.test(nome))) return g.grupo;
    return GRUPO_OUTRAS;
  }
  const sobreposicao = (vagas, a, b) => vagas.filter((v) => (v.tecs || []).indexOf(a) >= 0 && (v.tecs || []).indexOf(b) >= 0).length;
  // publico = versão do site (publicar-painel.py): sem status, motivo e observação.
  function csv(vagas, publico) {
    const cols = ['plataforma', 'linkedin_id', 'id_externo', 'titulo', 'empresa', 'cidade', 'abrangencia', 'pais', 'estado', 'nivel', 'modelo', 'tipo_cargo', 'status', 'data_vista', 'origem', 'motivo', 'obs', 'link', 'salario_min', 'salario_max', 'salario_moeda', 'salario_periodo', 'q', 'idade', 'faixa_idade', 'candidatura']
      .filter((c) => !publico || ['status', 'motivo', 'obs'].indexOf(c) < 0);
    const esc = (x) => { const s = x == null ? '' : String(x); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return [cols.join(';')].concat(vagas.map((v) => cols.map((c) => esc(c === 'idade' ? (v._idade || {}).txt : c === 'faixa_idade' ? (v._idade || {}).faixa : c === 'candidatura' ? candidaturaDe(v) : v[c])).join(';'))).join('\r\n');
  }
  const api = { sem, configurarVocab, ETAPAS, FAIXAS, plataformaDe, salarioMensalBRL, faixaSalarioDe, salarioTxt, nivelDe, modeloDe, remotoDe, abrangenciaDe, localDe, localLegenda, empresaDe, INTERMEDIARIAS, ehIntermediaria, semId, salarioPorMoeda, dicaMoedaPeriodo, diasAbertas, IDADES, idadeDe, CANDIDATURAS, fechadaDe, candidaturaDe, mediana, MOEDAS_NOME, PERIODOS_NOME, tipoDe, mesDe, temObs, compilar, marcar, filtrar, contar, contarEtapas, contarConceitos, contarPesos, OU_TAGS, qualidadeDe, PAIS_GENERICOS, GRUPO_BASE, GRUPO_OUTRAS, paisFilhos, rotuloTec, grupoDaTec, sobreposicao, csv };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.VagasLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
